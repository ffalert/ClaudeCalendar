from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class AlertRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    condition_type: str
    condition_config: dict[str, Any] = {}
    notification_channels: list[str] = ["screen"]
    is_active: bool = True
    cooldown_minutes: int = 60


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    condition_type: Optional[str] = None
    condition_config: Optional[dict[str, Any]] = None
    notification_channels: Optional[list[str]] = None
    is_active: Optional[bool] = None
    cooldown_minutes: Optional[int] = None


class AlertRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: Optional[str] = None
    condition_type: str
    condition_config: dict[str, Any] = {}
    notification_channels: list[str] = ["screen"]
    is_active: bool = True
    cooldown_minutes: int = 60
    last_triggered_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AlertHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    alert_rule_id: str
    triggered_at: datetime
    condition_snapshot: Optional[dict[str, Any]] = None
    notification_sent: bool = False
    notification_channels_used: Optional[list[str]] = None
    created_at: datetime
