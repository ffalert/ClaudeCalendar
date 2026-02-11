from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from app.models.agent import (
    AgentDefinitionResponse,
    AgentLogResponse,
    AgentRunCreate,
    AgentRunResponse,
)
from app.models.common import MessageResponse
from app.services.agent_service import AgentService

router = APIRouter(prefix="/agents", tags=["agents"])

_service = AgentService()


# --- Definitions ---


@router.get("/definitions", response_model=list[AgentDefinitionResponse])
async def list_definitions(
    active_only: bool = Query(False),
) -> list[dict]:
    return await _service.list_definitions(active_only=active_only)


@router.get("/definitions/{definition_id}", response_model=AgentDefinitionResponse)
async def get_definition(definition_id: str) -> dict:
    return await _service.get_definition(definition_id)


# --- Runs ---


@router.get("/runs", response_model=list[AgentRunResponse])
async def list_runs(
    definition_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
) -> list[dict]:
    return await _service.list_runs(definition_id=definition_id, status=status)


@router.post("/runs", response_model=AgentRunResponse, status_code=201)
async def spawn_agent(body: AgentRunCreate) -> dict:
    return await _service.spawn_agent(body)


@router.get("/runs/{run_id}", response_model=AgentRunResponse)
async def get_run(run_id: str) -> dict:
    return await _service.get_run(run_id)


@router.post("/runs/{run_id}/cancel", response_model=AgentRunResponse)
async def cancel_run(run_id: str) -> dict:
    return await _service.cancel_run(run_id)


@router.get("/runs/{run_id}/logs", response_model=list[AgentLogResponse])
async def get_run_logs(run_id: str) -> list[dict]:
    return await _service.get_run_logs(run_id)


# --- Sessions ---


@router.get("/sessions")
async def list_sessions() -> list[dict]:
    return _service.list_sessions()
