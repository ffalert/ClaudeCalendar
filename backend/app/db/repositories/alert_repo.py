from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class AlertRepository:
    @property
    def _client(self):
        return get_supabase()

    # --- Rules ---

    async def get_rule(self, rule_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("alert_rules").select("*").eq("id", rule_id).execute
        )
        return result.data[0] if result.data else None

    async def list_rules(self, active_only: bool = False) -> list[dict]:
        query = self._client.table("alert_rules").select("*").order("created_at")
        if active_only:
            query = query.eq("is_active", True)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def create_rule(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("alert_rules").insert(data).execute
        )
        return result.data[0]

    async def update_rule(self, rule_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("alert_rules")
            .update(data)
            .eq("id", rule_id)
            .execute
        )
        return result.data[0]

    async def delete_rule(self, rule_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("alert_rules").delete().eq("id", rule_id).execute
        )

    # --- History ---

    async def create_history(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("alert_history").insert(data).execute
        )
        return result.data[0]

    async def list_history_by_rule(self, rule_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("alert_history")
            .select("*")
            .eq("alert_rule_id", rule_id)
            .order("triggered_at", desc=True)
            .execute
        )
        return result.data
