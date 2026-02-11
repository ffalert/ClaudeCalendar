from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class HAConfigCreate(BaseModel):
    url: str
    token: str


class HAConfigResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    url: str
    token: str
    is_connected: bool = False
    last_connected_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class RoomEntityCreate(BaseModel):
    room_id: str
    entity_id: str
    entity_type: str
    display_name: str
    icon: Optional[str] = None
    sort_order: int = 0
    config: dict[str, Any] = {}


class RoomEntityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    room_id: str
    entity_id: str
    entity_type: str
    display_name: str
    icon: Optional[str] = None
    sort_order: int = 0
    config: dict[str, Any] = {}
    created_at: datetime


class RoomCreate(BaseModel):
    name: str
    icon: Optional[str] = None
    sort_order: int = 0


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    icon: Optional[str] = None
    sort_order: Optional[int] = None


class RoomResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    icon: Optional[str] = None
    sort_order: int = 0
    entities: list[RoomEntityResponse] = []
    created_at: datetime
    updated_at: datetime


class SceneCreate(BaseModel):
    name: str
    icon: Optional[str] = None
    ha_scene_id: str
    room_id: Optional[str] = None
    sort_order: int = 0


class SceneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    icon: Optional[str] = None
    ha_scene_id: str
    room_id: Optional[str] = None
    sort_order: int = 0
    created_at: datetime


class DeviceCommandRequest(BaseModel):
    entity_id: str
    command: str
    data: Optional[dict[str, Any]] = None
