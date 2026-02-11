from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class ScheduledJobCreate(BaseModel):
    name: str
    agent_definition_id: Optional[str] = None
    cron_expression: str
    description: Optional[str] = None
    is_active: bool = True
    config: dict[str, Any] = {}


class ScheduledJobUpdate(BaseModel):
    name: Optional[str] = None
    agent_definition_id: Optional[str] = None
    cron_expression: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    config: Optional[dict[str, Any]] = None


class ScheduledJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    agent_definition_id: Optional[str] = None
    cron_expression: str
    description: Optional[str] = None
    is_active: bool = True
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    config: dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime
