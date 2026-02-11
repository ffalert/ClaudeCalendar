from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class ApiUsageRepository:
    @property
    def _client(self):
        return get_supabase()

    async def create(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("api_usage").insert(data).execute
        )
        return result.data[0]

    async def list_by_date_range(self, start: str, end: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("api_usage")
            .select("*")
            .gte("recorded_at", start)
            .lte("recorded_at", end)
            .order("recorded_at", desc=True)
            .execute
        )
        return result.data

    async def list_by_agent_run(self, agent_run_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("api_usage")
            .select("*")
            .eq("agent_run_id", agent_run_id)
            .order("recorded_at")
            .execute
        )
        return result.data

    async def get_total_cost(self, start: str, end: str) -> float:
        result = await asyncio.to_thread(
            self._client.table("api_usage")
            .select("cost_usd")
            .gte("recorded_at", start)
            .lte("recorded_at", end)
            .execute
        )
        return sum(float(row["cost_usd"]) for row in result.data)
