from __future__ import annotations

from typing import Any

import structlog

from app.db.repositories.api_usage_repo import ApiUsageRepository

logger = structlog.get_logger()


class CostTrackingService:
    def __init__(self) -> None:
        self._repo = ApiUsageRepository()

    async def record_usage(
        self,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cost_usd: float,
        agent_run_id: str | None = None,
    ) -> dict:
        data: dict[str, Any] = {
            "model": model,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "cost_usd": cost_usd,
        }
        if agent_run_id:
            data["agent_run_id"] = agent_run_id
        return await self._repo.create(data)

    async def get_usage_by_date_range(self, start: str, end: str) -> list[dict]:
        return await self._repo.list_by_date_range(start, end)

    async def get_usage_by_run(self, agent_run_id: str) -> list[dict]:
        return await self._repo.list_by_agent_run(agent_run_id)

    async def get_total_cost(self, start: str, end: str) -> dict[str, Any]:
        total = await self._repo.get_total_cost(start, end)
        records = await self._repo.list_by_date_range(start, end)
        total_input_tokens = sum(r.get("input_tokens", 0) for r in records)
        total_output_tokens = sum(r.get("output_tokens", 0) for r in records)
        return {
            "total_cost_usd": total,
            "total_input_tokens": total_input_tokens,
            "total_output_tokens": total_output_tokens,
            "record_count": len(records),
        }
