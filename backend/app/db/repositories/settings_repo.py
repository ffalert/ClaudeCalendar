from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class SettingsRepository:
    @property
    def _client(self):
        return get_supabase()

    async def get_by_key(self, key: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("settings").select("*").eq("key", key).limit(1).execute
        )
        return result.data[0] if result.data else None

    async def get_by_category(self, category: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("settings")
            .select("*")
            .eq("category", category)
            .order("key")
            .execute
        )
        return result.data

    async def upsert(self, key: str, value: object, category: str = "general", description: str | None = None) -> dict:
        data: dict = {"key": key, "value": value}
        if category:
            data["category"] = category
        if description:
            data["description"] = description
        result = await asyncio.to_thread(
            self._client.table("settings")
            .upsert(data, on_conflict="key")
            .execute
        )
        return result.data[0]

    async def get_all(self) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("settings").select("*").order("category,key").execute
        )
        return result.data
