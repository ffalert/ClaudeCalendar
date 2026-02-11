from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class CalendarRepository:
    @property
    def _client(self):
        return get_supabase()

    async def get_by_id(self, calendar_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("calendars").select("*").eq("id", calendar_id).execute
        )
        return result.data[0] if result.data else None

    async def get_all(self) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("calendars").select("*").order("created_at").execute
        )
        return result.data

    async def get_primary(self) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("calendars")
            .select("*")
            .eq("is_primary", True)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def get_by_google_id(self, google_calendar_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("calendars")
            .select("*")
            .eq("google_calendar_id", google_calendar_id)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def create(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("calendars").insert(data).execute
        )
        return result.data[0]

    async def update(self, calendar_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("calendars").update(data).eq("id", calendar_id).execute
        )
        return result.data[0]

    async def delete(self, calendar_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("calendars").delete().eq("id", calendar_id).execute
        )
