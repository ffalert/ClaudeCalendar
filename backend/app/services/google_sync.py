from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import structlog

from app.core.events import EventType, event_bus
from app.core.exceptions import ExternalServiceError
from app.db.repositories.calendar_repo import CalendarRepository
from app.db.repositories.event_repo import EventRepository
from app.db.repositories.settings_repo import SettingsRepository
from app.integrations.google.auth import refresh_access_token
from app.integrations.google.calendar_client import GoogleCalendarClient

logger = structlog.get_logger()


class GoogleSyncService:
    def __init__(self) -> None:
        self._calendar_repo = CalendarRepository()
        self._event_repo = EventRepository()
        self._settings_repo = SettingsRepository()

    async def _get_client(self) -> GoogleCalendarClient:
        setting = await self._settings_repo.get_by_key("google_tokens")
        if not setting or not setting.get("value"):
            raise ExternalServiceError("Google account not connected")

        tokens = setting["value"]
        access_token = tokens.get("access_token")
        refresh_token = tokens.get("refresh_token")

        if not access_token or not refresh_token:
            raise ExternalServiceError("Invalid Google tokens")

        return GoogleCalendarClient(access_token)

    async def _refresh_and_get_client(self) -> GoogleCalendarClient:
        setting = await self._settings_repo.get_by_key("google_tokens")
        if not setting or not setting.get("value"):
            raise ExternalServiceError("Google account not connected")

        tokens = setting["value"]
        refresh_token = tokens.get("refresh_token")
        if not refresh_token:
            raise ExternalServiceError("No refresh token available")

        new_tokens = await refresh_access_token(refresh_token)
        # Preserve refresh_token if not returned in new response
        if "refresh_token" not in new_tokens:
            new_tokens["refresh_token"] = refresh_token

        await self._settings_repo.upsert(
            key="google_tokens",
            value=new_tokens,
            category="auth",
            description="Google OAuth tokens",
        )

        return GoogleCalendarClient(new_tokens["access_token"])

    async def sync_calendars(self) -> list[dict]:
        client = await self._refresh_and_get_client()
        google_calendars = await client.list_calendars()
        synced = []

        for gcal in google_calendars:
            google_id = gcal["id"]
            existing = await self._calendar_repo.get_by_google_id(google_id)

            cal_data = {
                "name": gcal.get("summary", "Untitled"),
                "color": gcal.get("backgroundColor", "#3b82f6"),
                "google_calendar_id": google_id,
                "is_primary": gcal.get("primary", False),
            }

            if existing:
                updated = await self._calendar_repo.update(existing["id"], cal_data)
                synced.append(updated)
            else:
                created = await self._calendar_repo.create(cal_data)
                synced.append(created)

        logger.info("calendars_synced", count=len(synced))
        return synced

    async def sync_events(self, calendar_id: str | None = None) -> dict[str, int]:
        client = await self._refresh_and_get_client()

        if calendar_id:
            calendars = [await self._calendar_repo.get_by_id(calendar_id)]
            calendars = [c for c in calendars if c and c.get("google_calendar_id")]
        else:
            all_cals = await self._calendar_repo.get_all()
            calendars = [c for c in all_cals if c.get("google_calendar_id")]

        stats = {"created": 0, "updated": 0, "deleted": 0}

        for cal in calendars:
            cal_stats = await self._sync_calendar_events(client, cal)
            stats["created"] += cal_stats["created"]
            stats["updated"] += cal_stats["updated"]
            stats["deleted"] += cal_stats["deleted"]

        if stats["created"] or stats["updated"] or stats["deleted"]:
            await event_bus.publish(
                EventType.CALENDAR_UPDATED,
                {"action": "synced", "stats": stats},
            )

        return stats

    async def _sync_calendar_events(
        self, client: GoogleCalendarClient, calendar: dict
    ) -> dict[str, int]:
        google_cal_id = calendar["google_calendar_id"]
        sync_token = calendar.get("sync_token")
        stats = {"created": 0, "updated": 0, "deleted": 0}

        page_token = None
        while True:
            result = await client.list_events(
                calendar_id=google_cal_id,
                sync_token=sync_token,
                page_token=page_token,
            )

            # Sync token expired - do full sync
            if result.get("sync_expired"):
                logger.info("sync_token_expired", calendar_id=calendar["id"])
                await self._calendar_repo.update(calendar["id"], {"sync_token": None})
                result = await client.list_events(
                    calendar_id=google_cal_id,
                    time_min=datetime(2020, 1, 1, tzinfo=timezone.utc),
                )

            for item in result.get("items", []):
                item_stats = await self._process_google_event(item, calendar["id"])
                stats[item_stats] += 1

            page_token = result.get("nextPageToken")
            if not page_token:
                break

        # Store new sync token
        new_sync_token = result.get("nextSyncToken")
        if new_sync_token:
            await self._calendar_repo.update(
                calendar["id"], {"sync_token": new_sync_token}
            )

        logger.info(
            "calendar_events_synced",
            calendar_id=calendar["id"],
            **stats,
        )
        return stats

    async def _process_google_event(
        self, google_event: dict[str, Any], calendar_id: str
    ) -> str:
        google_event_id = google_event.get("id", "")
        existing = await self._event_repo.get_by_google_event_id(google_event_id)

        # Cancelled event = delete
        if google_event.get("status") == "cancelled":
            if existing and not existing.get("is_deleted"):
                await self._event_repo.soft_delete(existing["id"])
                return "deleted"
            return "deleted"

        event_data = self._map_google_event(google_event, calendar_id)

        if existing:
            # Server wins: only update if Google etag changed
            if existing.get("google_etag") != google_event.get("etag"):
                await self._event_repo.update(existing["id"], event_data)
                return "updated"
            return "updated"
        else:
            event_data["google_event_id"] = google_event_id
            await self._event_repo.create(event_data)
            return "created"

    def _map_google_event(
        self, google_event: dict[str, Any], calendar_id: str
    ) -> dict[str, Any]:
        start = google_event.get("start", {})
        end = google_event.get("end", {})
        all_day = "date" in start

        if all_day:
            start_time = start["date"] + "T00:00:00Z"
            end_time = end["date"] + "T00:00:00Z"
        else:
            start_time = start.get("dateTime", "")
            end_time = end.get("dateTime", "")

        return {
            "calendar_id": calendar_id,
            "title": google_event.get("summary", "Untitled"),
            "description": google_event.get("description"),
            "location": google_event.get("location"),
            "start_time": start_time,
            "end_time": end_time,
            "all_day": all_day,
            "recurrence_rule": (google_event.get("recurrence") or [None])[0],
            "google_etag": google_event.get("etag"),
        }

    async def push_event_to_google(self, event_id: str) -> dict | None:
        client = await self._refresh_and_get_client()
        event = await self._event_repo.get_by_id(event_id)
        if not event:
            return None

        cal = await self._calendar_repo.get_by_id(event["calendar_id"])
        if not cal or not cal.get("google_calendar_id"):
            return None

        google_data = {
            "summary": event["title"],
            "description": event.get("description"),
            "location": event.get("location"),
            "start": {"dateTime": event["start_time"]} if not event.get("all_day") else {"date": event["start_time"][:10]},
            "end": {"dateTime": event["end_time"]} if not event.get("all_day") else {"date": event["end_time"][:10]},
        }

        google_event_id = event.get("google_event_id")
        if google_event_id:
            result = await client.update_event(
                cal["google_calendar_id"], google_event_id, google_data
            )
        else:
            result = await client.create_event(cal["google_calendar_id"], google_data)
            await self._event_repo.update(event_id, {
                "google_event_id": result["id"],
                "google_etag": result.get("etag"),
            })

        return result
