from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class SettingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    key: str
    value: Any
    category: str = "general"
    description: Optional[str] = None
    updated_at: datetime


class SettingUpdate(BaseModel):
    value: Any
