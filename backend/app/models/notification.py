from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class NotificationCreate(BaseModel):
    type: str
    title: str
    message: str
    source: str
    source_id: Optional[str] = None
    action_url: Optional[str] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    type: str
    title: str
    message: str
    source: str
    source_id: Optional[str] = None
    is_read: bool = False
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListParams(BaseModel):
    unread_only: bool = False
    limit: int = 50
    offset: int = 0
