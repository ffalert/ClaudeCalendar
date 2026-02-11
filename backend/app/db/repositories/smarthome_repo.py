from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class SmartHomeRepository:
    @property
    def _client(self):
        return get_supabase()

    # --- HA Config ---

    async def get_ha_config(self) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("ha_config").select("*").limit(1).execute
        )
        return result.data[0] if result.data else None

    async def upsert_ha_config(self, data: dict) -> dict:
        existing = await self.get_ha_config()
        if existing:
            result = await asyncio.to_thread(
                self._client.table("ha_config")
                .update(data)
                .eq("id", existing["id"])
                .execute
            )
        else:
            result = await asyncio.to_thread(
                self._client.table("ha_config").insert(data).execute
            )
        return result.data[0]

    # --- Rooms ---

    async def get_room(self, room_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("rooms").select("*").eq("id", room_id).execute
        )
        return result.data[0] if result.data else None

    async def list_rooms(self) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("rooms").select("*").order("sort_order").execute
        )
        return result.data

    async def create_room(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("rooms").insert(data).execute
        )
        return result.data[0]

    async def update_room(self, room_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("rooms").update(data).eq("id", room_id).execute
        )
        return result.data[0]

    async def delete_room(self, room_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("rooms").delete().eq("id", room_id).execute
        )

    # --- Room Entities ---

    async def get_entity(self, entity_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("room_entities")
            .select("*")
            .eq("id", entity_id)
            .execute
        )
        return result.data[0] if result.data else None

    async def list_entities_by_room(self, room_id: str) -> list[dict]:
        result = await asyncio.to_thread(
            self._client.table("room_entities")
            .select("*")
            .eq("room_id", room_id)
            .order("sort_order")
            .execute
        )
        return result.data

    async def create_entity(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("room_entities").insert(data).execute
        )
        return result.data[0]

    async def update_entity(self, entity_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("room_entities")
            .update(data)
            .eq("id", entity_id)
            .execute
        )
        return result.data[0]

    async def delete_entity(self, entity_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("room_entities").delete().eq("id", entity_id).execute
        )

    # --- Scenes ---

    async def get_scene(self, scene_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("scenes").select("*").eq("id", scene_id).execute
        )
        return result.data[0] if result.data else None

    async def list_scenes(self, room_id: str | None = None) -> list[dict]:
        query = self._client.table("scenes").select("*").order("sort_order")
        if room_id:
            query = query.eq("room_id", room_id)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def create_scene(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("scenes").insert(data).execute
        )
        return result.data[0]

    async def delete_scene(self, scene_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("scenes").delete().eq("id", scene_id).execute
        )
