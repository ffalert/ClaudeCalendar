from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import httpx
import structlog

from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger()

BASE_URL = "https://www.googleapis.com/calendar/v3"


class GoogleCalendarClient:
    def __init__(self, access_token: str) -> None:
        self._access_token = access_token

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self._access_token}"}

    async def list_calendars(self) -> list[dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{BASE_URL}/users/me/calendarList", headers=self._headers()
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Google Calendar list failed: {resp.status_code}")
        return resp.json().get("items", [])

    async def list_events(
        self,
        calendar_id: str = "primary",
        time_min: datetime | None = None,
        time_max: datetime | None = None,
        sync_token: str | None = None,
        page_token: str | None = None,
        max_results: int = 250,
    ) -> dict[str, Any]:
        params: dict[str, Any] = {
            "maxResults": max_results,
            "singleEvents": "true",
            "orderBy": "startTime",
        }
        if sync_token:
            params = {"syncToken": sync_token}
        else:
            if time_min:
                params["timeMin"] = time_min.isoformat()
            if time_max:
                params["timeMax"] = time_max.isoformat()
        if page_token:
            params["pageToken"] = page_token

        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{BASE_URL}/calendars/{calendar_id}/events",
                headers=self._headers(),
                params=params,
            )
        if resp.status_code == 410:
            # Sync token expired, caller should do full sync
            return {"items": [], "sync_expired": True}
        if resp.status_code != 200:
            raise ExternalServiceError(f"Google Calendar events failed: {resp.status_code}")
        return resp.json()

    async def get_event(self, calendar_id: str, event_id: str) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{BASE_URL}/calendars/{calendar_id}/events/{event_id}",
                headers=self._headers(),
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Google Calendar get event failed: {resp.status_code}")
        return resp.json()

    async def create_event(
        self, calendar_id: str, event_data: dict[str, Any]
    ) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{BASE_URL}/calendars/{calendar_id}/events",
                headers=self._headers(),
                json=event_data,
            )
        if resp.status_code not in (200, 201):
            raise ExternalServiceError(f"Google Calendar create event failed: {resp.status_code}")
        return resp.json()

    async def update_event(
        self, calendar_id: str, event_id: str, event_data: dict[str, Any]
    ) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.patch(
                f"{BASE_URL}/calendars/{calendar_id}/events/{event_id}",
                headers=self._headers(),
                json=event_data,
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Google Calendar update event failed: {resp.status_code}")
        return resp.json()

    async def delete_event(self, calendar_id: str, event_id: str) -> None:
        async with httpx.AsyncClient() as client:
            resp = await client.delete(
                f"{BASE_URL}/calendars/{calendar_id}/events/{event_id}",
                headers=self._headers(),
            )
        if resp.status_code not in (200, 204):
            raise ExternalServiceError(f"Google Calendar delete event failed: {resp.status_code}")

    async def watch_calendar(
        self, calendar_id: str, webhook_url: str, channel_id: str
    ) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{BASE_URL}/calendars/{calendar_id}/events/watch",
                headers=self._headers(),
                json={
                    "id": channel_id,
                    "type": "web_hook",
                    "address": webhook_url,
                },
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Google Calendar watch failed: {resp.status_code}")
        return resp.json()
