from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class AgentDefinitionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    slug: str
    description: Optional[str] = None
    system_prompt_path: Optional[str] = None
    default_schedule: Optional[str] = None
    is_active: bool = True
    config: dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime


class AgentRunCreate(BaseModel):
    agent_definition_id: str
    trigger_type: str = "manual"
    input_data: Optional[dict[str, Any]] = None


class AgentRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agent_definition_id: str
    status: str
    trigger_type: str
    session_id: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    input_data: Optional[dict[str, Any]] = None
    output_data: Optional[dict[str, Any]] = None
    tokens_used: int = 0
    cost_usd: float = 0
    created_at: datetime


class AgentLogCreate(BaseModel):
    agent_run_id: str
    level: str = "info"
    message: str
    metadata: Optional[dict[str, Any]] = None


class AgentLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agent_run_id: str
    level: str
    message: str
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime


class AgentContextUpsert(BaseModel):
    context_key: str
    context_value: dict[str, Any] = {}
    expires_at: Optional[datetime] = None


class AgentContextResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agent_definition_id: str
    context_key: str
    context_value: dict[str, Any] = {}
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
