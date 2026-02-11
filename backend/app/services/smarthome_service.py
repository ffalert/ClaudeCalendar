from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import structlog

from app.core.exceptions import ExternalServiceError, NotFoundError
from app.db.repositories.smarthome_repo import SmartHomeRepository
from app.integrations.homeassistant.client import HomeAssistantClient
from app.integrations.homeassistant.discovery import discover_home_assistant
from app.integrations.homeassistant.entity_mapper import (
    entity_domain,
    filter_and_map_entities,
    map_entity,
)

logger = structlog.get_logger()


class SmartHomeService:
    def __init__(self) -> None:
        self._repo = SmartHomeRepository()

    # ── Configuration ─────────────────────────────────────────

    async def get_config(self) -> dict | None:
        return await self._repo.get_ha_config()

    async def save_config(self, url: str, token: str) -> dict:
        # Test before saving
        ok = await self.test_connection(url, token)
        data: dict[str, Any] = {
            "url": url.rstrip("/"),
            "token": token,
            "is_connected": ok,
        }
        if ok:
            data["last_connected_at"] = datetime.now(timezone.utc).isoformat()
        config = await self._repo.upsert_ha_config(data)
        logger.info("ha_config_saved", connected=ok)
        return config

    async def test_connection(self, url: str, token: str) -> bool:
        client = HomeAssistantClient(url=url, token=token)
        return await client.check_connection()

    async def discover(self) -> list[dict[str, Any]]:
        return await discover_home_assistant()

    # ── Entities ──────────────────────────────────────────────

    async def _get_client(self) -> HomeAssistantClient:
        config = await self._repo.get_ha_config()
        if not config:
            raise ExternalServiceError("Home Assistant not configured")
        return HomeAssistantClient(url=config["url"], token=config["token"])

    async def get_all_entities(self) -> list[dict[str, Any]]:
        client = await self._get_client()
        states = await client.get_states()
        return filter_and_map_entities(states)

    async def get_rooms_with_entities(self) -> list[dict[str, Any]]:
        rooms = await self._repo.list_rooms()
        client = await self._get_client()

        # Fetch all HA states once for efficiency
        try:
            all_states = await client.get_states()
            state_map = {s["entity_id"]: s for s in all_states}
        except Exception:
            logger.warning("ha_states_fetch_failed")
            state_map = {}

        result = []
        for room in rooms:
            entities = await self._repo.list_entities_by_room(room["id"])
            enriched = []
            for ent in entities:
                ha_state = state_map.get(ent["entity_id"])
                enriched.append({
                    **ent,
                    "state": ha_state.get("state") if ha_state else "unavailable",
                    "attributes": ha_state.get("attributes", {}) if ha_state else {},
                    "last_changed": ha_state.get("last_changed") if ha_state else None,
                })
            active = sum(
                1
                for e in enriched
                if e["state"] not in ("off", "unavailable", "unknown", "idle", "closed")
            )
            result.append({
                **room,
                "entities": enriched,
                "active_count": active,
                "total_count": len(enriched),
            })
        return result

    # ── Device Control ────────────────────────────────────────

    async def control_device(
        self, entity_id: str, command: str, data: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        client = await self._get_client()
        domain = entity_domain(entity_id)

        service_data = {"entity_id": entity_id}
        if data:
            service_data.update(data)

        command_map: dict[str, tuple[str, str]] = {
            "turn_on": (domain, "turn_on"),
            "turn_off": (domain, "turn_off"),
            "toggle": (domain, "toggle"),
            "set_temperature": ("climate", "set_temperature"),
            "set_hvac_mode": ("climate", "set_hvac_mode"),
            "open_cover": ("cover", "open_cover"),
            "close_cover": ("cover", "close_cover"),
            "stop_cover": ("cover", "stop_cover"),
            "media_play_pause": ("media_player", "media_play_pause"),
            "media_play": ("media_player", "media_play"),
            "media_pause": ("media_player", "media_pause"),
            "media_stop": ("media_player", "media_stop"),
            "volume_set": ("media_player", "volume_set"),
            "lock": ("lock", "lock"),
            "unlock": ("lock", "unlock"),
        }

        if command not in command_map:
            raise ExternalServiceError(f"Unknown command: {command}")

        svc_domain, svc_name = command_map[command]
        await client.call_service(svc_domain, svc_name, service_data)
        logger.info("device_controlled", entity_id=entity_id, command=command)

        # Return updated state
        updated = await client.get_state(entity_id)
        return map_entity(updated)

    # ── Scenes ────────────────────────────────────────────────

    async def activate_scene(self, scene_id: str) -> dict:
        scene = await self._repo.get_scene(scene_id)
        if not scene:
            raise NotFoundError(f"Scene {scene_id} not found")
        client = await self._get_client()
        await client.call_service("scene", "turn_on", {"entity_id": scene["ha_scene_id"]})
        logger.info("scene_activated", scene_id=scene_id, ha_scene_id=scene["ha_scene_id"])
        return scene

    async def list_scenes(self, room_id: str | None = None) -> list[dict]:
        return await self._repo.list_scenes(room_id)

    async def create_scene(self, data: dict) -> dict:
        return await self._repo.create_scene(data)

    # ── Rooms ─────────────────────────────────────────────────

    async def create_room(self, name: str, icon: str | None = None, sort_order: int = 0) -> dict:
        return await self._repo.create_room({
            "name": name,
            "icon": icon,
            "sort_order": sort_order,
        })

    async def update_room(self, room_id: str, data: dict) -> dict:
        room = await self._repo.get_room(room_id)
        if not room:
            raise NotFoundError(f"Room {room_id} not found")
        return await self._repo.update_room(room_id, data)

    async def delete_room(self, room_id: str) -> None:
        room = await self._repo.get_room(room_id)
        if not room:
            raise NotFoundError(f"Room {room_id} not found")
        await self._repo.delete_room(room_id)

    async def assign_entity_to_room(
        self,
        room_id: str,
        entity_id: str,
        display_name: str,
        entity_type: str = "",
        icon: str | None = None,
        sort_order: int = 0,
    ) -> dict:
        room = await self._repo.get_room(room_id)
        if not room:
            raise NotFoundError(f"Room {room_id} not found")

        if not entity_type:
            entity_type = entity_domain(entity_id)

        return await self._repo.create_entity({
            "room_id": room_id,
            "entity_id": entity_id,
            "entity_type": entity_type,
            "display_name": display_name,
            "icon": icon,
            "sort_order": sort_order,
        })

    async def remove_entity_from_room(self, room_id: str, entity_id: str) -> None:
        await self._repo.delete_entity(entity_id)
