from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from app.models.calendar import (
    CalendarCreate,
    CalendarResponse,
    EventCreate,
    EventResponse,
    EventUpdate,
)
from app.models.common import MessageResponse
from app.services.calendar_service import CalendarService

router = APIRouter(prefix="/calendar", tags=["calendar"])

_service = CalendarService()


@router.get("/events", response_model=list[EventResponse])
async def list_events(
    start: str = Query(..., description="ISO start datetime"),
    end: str = Query(..., description="ISO end datetime"),
    calendar_id: Optional[str] = Query(None),
) -> list[dict]:
    return await _service.list_events(start, end, calendar_id)


@router.get("/events/{event_id}", response_model=EventResponse)
async def get_event(event_id: str) -> dict:
    return await _service.get_event(event_id)


@router.post("/events", response_model=EventResponse, status_code=201)
async def create_event(body: EventCreate) -> dict:
    return await _service.create_event(body)


@router.put("/events/{event_id}", response_model=EventResponse)
async def update_event(event_id: str, body: EventUpdate) -> dict:
    return await _service.update_event(event_id, body)


@router.delete("/events/{event_id}", response_model=MessageResponse)
async def delete_event(event_id: str) -> dict:
    await _service.delete_event(event_id)
    return {"message": f"Event {event_id} deleted"}


@router.get("/calendars", response_model=list[CalendarResponse])
async def list_calendars() -> list[dict]:
    return await _service.list_calendars()


@router.post("/calendars", response_model=CalendarResponse, status_code=201)
async def create_calendar(body: CalendarCreate) -> dict:
    return await _service.create_calendar(body)


@router.get("/conflicts", response_model=list[EventResponse])
async def check_conflicts(
    start: str = Query(..., description="ISO start datetime"),
    end: str = Query(..., description="ISO end datetime"),
    exclude_event_id: Optional[str] = Query(None),
) -> list[dict]:
    return await _service.check_conflicts(start, end, exclude_event_id)
