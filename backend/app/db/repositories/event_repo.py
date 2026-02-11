from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class EventRepository:
    @property
    def _client(self):
        return get_supabase()

    async def get_by_id(self, event_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("events").select("*").eq("id", event_id).execute
        )
        return result.data[0] if result.data else None

    async def list_by_date_range(
        self,
        start: str,
        end: str,
        calendar_id: str | None = None,
    ) -> list[dict]:
        query = (
            self._client.table("events")
            .select("*")
            .eq("is_deleted", False)
            .lte("start_time", end)
            .gte("end_time", start)
            .order("start_time")
        )
        if calendar_id:
            query = query.eq("calendar_id", calendar_id)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def list_by_calendar(self, calendar_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("events")
            .select("*")
            .eq("calendar_id", calendar_id)
            .eq("is_deleted", False)
            .order("start_time")
            .execute
        )
        return result.data

    async def create(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("events").insert(data).execute
        )
        return result.data[0]

    async def update(self, event_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("events").update(data).eq("id", event_id).execute
        )
        return result.data[0]

    async def delete(self, event_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("events").delete().eq("id", event_id).execute
        )

    async def soft_delete(self, event_id: str) -> dict:
        result = await asyncio.to_thread(
            self._client.table("events")
            .update({"is_deleted": True})
            .eq("id", event_id)
            .execute
        )
        return result.data[0]

    async def get_by_google_event_id(self, google_event_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("events")
            .select("*")
            .eq("google_event_id", google_event_id)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None
