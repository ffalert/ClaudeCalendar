from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from app.db.client import get_supabase


class SchedulerRepository:
    @property
    def _client(self):
        return get_supabase()

    async def get_by_id(self, job_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs")
            .select("*")
            .eq("id", job_id)
            .execute
        )
        return result.data[0] if result.data else None

    async def list_all(self) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs")
            .select("*")
            .order("created_at")
            .execute
        )
        return result.data

    async def get_active_jobs(self) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs")
            .select("*")
            .eq("is_active", True)
            .order("next_run_at")
            .execute
        )
        return result.data

    async def create(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs").insert(data).execute
        )
        return result.data[0]

    async def update(self, job_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs")
            .update(data)
            .eq("id", job_id)
            .execute
        )
        return result.data[0]

    async def delete(self, job_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("scheduled_jobs").delete().eq("id", job_id).execute
        )

    async def update_last_run(self, job_id: str, next_run_at: str | None = None) -> dict:
        data: dict = {"last_run_at": datetime.now(timezone.utc).isoformat()}
        if next_run_at:
            data["next_run_at"] = next_run_at
        result = await asyncio.to_thread(
            self._client.table("scheduled_jobs")
            .update(data)
            .eq("id", job_id)
            .execute
        )
        return result.data[0]
