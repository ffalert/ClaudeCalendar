from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class CalendarBase(BaseModel):
    name: str
    color: str = "#3b82f6"
    is_primary: bool = False
    google_calendar_id: Optional[str] = None


class CalendarCreate(CalendarBase):
    pass


class CalendarUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None
    is_primary: Optional[bool] = None
    google_calendar_id: Optional[str] = None
    sync_token: Optional[str] = None


class CalendarResponse(CalendarBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sync_token: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EventBase(BaseModel):
    title: str
    description: Optional[str] = None
    location: Optional[str] = None
    start_time: datetime
    end_time: datetime
    all_day: bool = False
    color: Optional[str] = None
    recurrence_rule: Optional[str] = None


class EventCreate(EventBase):
    calendar_id: str


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    all_day: Optional[bool] = None
    color: Optional[str] = None
    recurrence_rule: Optional[str] = None
    calendar_id: Optional[str] = None


class EventResponse(EventBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    calendar_id: str
    google_event_id: Optional[str] = None
    google_etag: Optional[str] = None
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


class EventListParams(BaseModel):
    start: datetime
    end: datetime
    calendar_id: Optional[str] = None
