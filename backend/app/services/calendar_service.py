from __future__ import annotations

import structlog

from app.core.events import EventType, event_bus
from app.core.exceptions import NotFoundError, ValidationError
from app.db.repositories.calendar_repo import CalendarRepository
from app.db.repositories.event_repo import EventRepository
from app.models.calendar import CalendarCreate, CalendarUpdate, EventCreate, EventUpdate

logger = structlog.get_logger()


class CalendarService:
    def __init__(self) -> None:
        self._event_repo = EventRepository()
        self._calendar_repo = CalendarRepository()

    # --- Events ---

    async def list_events(
        self,
        start: str,
        end: str,
        calendar_id: str | None = None,
    ) -> list[dict]:
        return await self._event_repo.list_by_date_range(start, end, calendar_id)

    async def get_event(self, event_id: str) -> dict:
        event = await self._event_repo.get_by_id(event_id)
        if not event or event.get("is_deleted"):
            raise NotFoundError(f"Event {event_id} not found")
        return event

    async def create_event(self, data: EventCreate) -> dict:
        if data.end_time <= data.start_time:
            raise ValidationError("end_time must be after start_time")

        event_data = data.model_dump()
        event_data["start_time"] = data.start_time.isoformat()
        event_data["end_time"] = data.end_time.isoformat()

        event = await self._event_repo.create(event_data)
        logger.info("event_created", event_id=event["id"])
        await event_bus.publish(EventType.CALENDAR_UPDATED, {"action": "created", "event_id": event["id"]})
        return event

    async def update_event(self, event_id: str, data: EventUpdate) -> dict:
        existing = await self.get_event(event_id)

        update_data = data.model_dump(exclude_unset=True)
        if "start_time" in update_data and update_data["start_time"]:
            update_data["start_time"] = update_data["start_time"].isoformat()
        if "end_time" in update_data and update_data["end_time"]:
            update_data["end_time"] = update_data["end_time"].isoformat()

        # Validate time ordering if both are being set or one is changing
        new_start = update_data.get("start_time") or existing["start_time"]
        new_end = update_data.get("end_time") or existing["end_time"]
        if new_end <= new_start:
            raise ValidationError("end_time must be after start_time")

        if not update_data:
            return existing

        event = await self._event_repo.update(event_id, update_data)
        logger.info("event_updated", event_id=event_id)
        await event_bus.publish(EventType.CALENDAR_UPDATED, {"action": "updated", "event_id": event_id})
        return event

    async def delete_event(self, event_id: str) -> dict:
        await self.get_event(event_id)
        event = await self._event_repo.soft_delete(event_id)
        logger.info("event_deleted", event_id=event_id)
        await event_bus.publish(EventType.CALENDAR_UPDATED, {"action": "deleted", "event_id": event_id})
        return event

    async def check_conflicts(
        self,
        start: str,
        end: str,
        exclude_event_id: str | None = None,
    ) -> list[dict]:
        events = await self._event_repo.list_by_date_range(start, end)
        if exclude_event_id:
            events = [e for e in events if e["id"] != exclude_event_id]
        return events

    # --- Calendars ---

    async def list_calendars(self) -> list[dict]:
        return await self._calendar_repo.get_all()

    async def get_calendar(self, calendar_id: str) -> dict:
        calendar = await self._calendar_repo.get_by_id(calendar_id)
        if not calendar:
            raise NotFoundError(f"Calendar {calendar_id} not found")
        return calendar

    async def create_calendar(self, data: CalendarCreate) -> dict:
        calendar = await self._calendar_repo.create(data.model_dump())
        logger.info("calendar_created", calendar_id=calendar["id"])
        return calendar

    async def update_calendar(self, calendar_id: str, data: CalendarUpdate) -> dict:
        await self.get_calendar(calendar_id)
        update_data = data.model_dump(exclude_unset=True)
        if not update_data:
            return await self.get_calendar(calendar_id)
        return await self._calendar_repo.update(calendar_id, update_data)

    async def delete_calendar(self, calendar_id: str) -> None:
        await self.get_calendar(calendar_id)
        await self._calendar_repo.delete(calendar_id)
        logger.info("calendar_deleted", calendar_id=calendar_id)
