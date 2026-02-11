from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from app.models.alert import (
    AlertHistoryResponse,
    AlertRuleCreate,
    AlertRuleResponse,
    AlertRuleUpdate,
)
from app.models.common import MessageResponse
from app.services.alert_service import AlertService

router = APIRouter(prefix="/alerts", tags=["alerts"])

_service = AlertService()


@router.get("/rules", response_model=list[AlertRuleResponse])
async def list_rules(
    active_only: bool = Query(False),
) -> list[dict]:
    return await _service.list_rules(active_only=active_only)


@router.get("/rules/{rule_id}", response_model=AlertRuleResponse)
async def get_rule(rule_id: str) -> dict:
    return await _service.get_rule(rule_id)


@router.post("/rules", response_model=AlertRuleResponse, status_code=201)
async def create_rule(body: AlertRuleCreate) -> dict:
    return await _service.create_rule(body)


@router.put("/rules/{rule_id}", response_model=AlertRuleResponse)
async def update_rule(rule_id: str, body: AlertRuleUpdate) -> dict:
    return await _service.update_rule(rule_id, body)


@router.delete("/rules/{rule_id}", response_model=MessageResponse)
async def delete_rule(rule_id: str) -> dict:
    await _service.delete_rule(rule_id)
    return {"message": f"Alert rule {rule_id} deleted"}


@router.post("/rules/{rule_id}/test")
async def test_rule(rule_id: str) -> dict:
    rule = await _service.get_rule(rule_id)
    triggered = await _service.evaluate_rule(rule, await _build_test_context(rule))
    return {"triggered": triggered, "rule_id": rule_id, "rule_name": rule["name"]}


@router.get("/rules/{rule_id}/history", response_model=list[AlertHistoryResponse])
async def list_rule_history(rule_id: str) -> list[dict]:
    return await _service.list_history(rule_id)


async def _build_test_context(rule: dict) -> dict:
    """Build evaluation context for a single rule test."""
    from app.workers.alert_worker import AlertWorker

    worker = AlertWorker()
    return await worker._build_context([rule])
