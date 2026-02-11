from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class NotificationRepository:
    @property
    def _client(self):
        return get_supabase()

    async def create(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("notifications").insert(data).execute
        )
        return result.data[0]

    async def list(
        self,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        query = (
            self._client.table("notifications")
            .select("*")
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
        )
        if unread_only:
            query = query.eq("is_read", False)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def mark_read(self, notification_id: str) -> dict:
        result = await asyncio.to_thread(
            self._client.table("notifications")
            .update({"is_read": True})
            .eq("id", notification_id)
            .execute
        )
        return result.data[0]

    async def mark_all_read(self) -> None:
        await asyncio.to_thread(
            self._client.table("notifications")
            .update({"is_read": True})
            .eq("is_read", False)
            .execute
        )

    async def count_unread(self) -> int:
        result = await asyncio.to_thread(
            self._client.table("notifications")
            .select("id", count="exact")
            .eq("is_read", False)
            .execute
        )
        return result.count or 0
