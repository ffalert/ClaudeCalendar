from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class AgentRepository:
    @property
    def _client(self):
        return get_supabase()

    # --- Definitions ---

    async def get_definition(self, definition_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("agent_definitions")
            .select("*")
            .eq("id", definition_id)
            .execute
        )
        return result.data[0] if result.data else None

    async def get_definition_by_slug(self, slug: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("agent_definitions")
            .select("*")
            .eq("slug", slug)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def list_definitions(self, active_only: bool = False) -> list[dict]:
        query = self._client.table("agent_definitions").select("*").order("name")
        if active_only:
            query = query.eq("is_active", True)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def create_definition(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_definitions").insert(data).execute
        )
        return result.data[0]

    async def update_definition(self, definition_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_definitions")
            .update(data)
            .eq("id", definition_id)
            .execute
        )
        return result.data[0]

    # --- Runs ---

    async def get_run(self, run_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("agent_runs").select("*").eq("id", run_id).execute
        )
        return result.data[0] if result.data else None

    async def list_runs(
        self, definition_id: str | None = None, status: str | None = None
    ) -> list[dict]:
        query = (
            self._client.table("agent_runs").select("*").order("created_at", desc=True)
        )
        if definition_id:
            query = query.eq("agent_definition_id", definition_id)
        if status:
            query = query.eq("status", status)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def create_run(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_runs").insert(data).execute
        )
        return result.data[0]

    async def update_run(self, run_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_runs").update(data).eq("id", run_id).execute
        )
        return result.data[0]

    # --- Logs ---

    async def create_log(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_logs").insert(data).execute
        )
        return result.data[0]

    async def list_logs_by_run(self, run_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("agent_logs")
            .select("*")
            .eq("agent_run_id", run_id)
            .order("created_at")
            .execute
        )
        return result.data

    # --- Context ---

    async def get_context(
        self, agent_definition_id: str, context_key: str
    ) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("agent_context")
            .select("*")
            .eq("agent_definition_id", agent_definition_id)
            .eq("context_key", context_key)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def upsert_context(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("agent_context")
            .upsert(data, on_conflict="agent_definition_id,context_key")
            .execute
        )
        return result.data[0]

    async def delete_context(
        self, agent_definition_id: str, context_key: str
    ) -> None:
        await asyncio.to_thread(
            self._client.table("agent_context")
            .delete()
            .eq("agent_definition_id", agent_definition_id)
            .eq("context_key", context_key)
            .execute
        )

    async def list_context_by_agent(self, agent_definition_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("agent_context")
            .select("*")
            .eq("agent_definition_id", agent_definition_id)
            .order("context_key")
            .execute
        )
        return result.data
