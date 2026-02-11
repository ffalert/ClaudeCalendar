from __future__ import annotations

from fastapi import APIRouter

from app.models.common import MessageResponse
from app.models.smarthome import (
    DeviceCommandRequest,
    HAConfigCreate,
    RoomCreate,
    RoomEntityCreate,
    RoomUpdate,
    SceneCreate,
)
from app.services.smarthome_service import SmartHomeService

router = APIRouter(prefix="/smarthome", tags=["smarthome"])

_service = SmartHomeService()


# ── Configuration ─────────────────────────────────────────────

@router.get("/config")
async def get_config() -> dict:
    config = await _service.get_config()
    if not config:
        return {"configured": False}
    return {**config, "configured": True}


@router.post("/config")
async def save_config(body: HAConfigCreate) -> dict:
    return await _service.save_config(body.url, body.token)


@router.post("/config/test")
async def test_connection(body: HAConfigCreate) -> dict:
    ok = await _service.test_connection(body.url, body.token)
    return {"connected": ok}


# ── Discovery ─────────────────────────────────────────────────

@router.get("/discover")
async def discover() -> dict:
    instances = await _service.discover()
    return {"instances": instances}


# ── Entities ──────────────────────────────────────────────────

@router.get("/entities")
async def list_entities() -> list[dict]:
    return await _service.get_all_entities()


# ── Rooms ─────────────────────────────────────────────────────

@router.get("/rooms")
async def list_rooms() -> list[dict]:
    return await _service.get_rooms_with_entities()


@router.post("/rooms", status_code=201)
async def create_room(body: RoomCreate) -> dict:
    return await _service.create_room(body.name, body.icon, body.sort_order)


@router.put("/rooms/{room_id}")
async def update_room(room_id: str, body: RoomUpdate) -> dict:
    return await _service.update_room(room_id, body.model_dump(exclude_unset=True))


@router.delete("/rooms/{room_id}", response_model=MessageResponse)
async def delete_room(room_id: str) -> dict:
    await _service.delete_room(room_id)
    return {"message": f"Room {room_id} deleted"}


@router.post("/rooms/{room_id}/entities", status_code=201)
async def assign_entity(room_id: str, body: RoomEntityCreate) -> dict:
    return await _service.assign_entity_to_room(
        room_id=room_id,
        entity_id=body.entity_id,
        display_name=body.display_name,
        entity_type=body.entity_type,
        icon=body.icon,
        sort_order=body.sort_order,
    )


@router.delete("/rooms/{room_id}/entities/{entity_id}", response_model=MessageResponse)
async def remove_entity(room_id: str, entity_id: str) -> dict:
    await _service.remove_entity_from_room(room_id, entity_id)
    return {"message": f"Entity {entity_id} removed from room {room_id}"}


# ── Device Control ────────────────────────────────────────────

@router.post("/control")
async def control_device(body: DeviceCommandRequest) -> dict:
    return await _service.control_device(body.entity_id, body.command, body.data)


# ── Scenes ────────────────────────────────────────────────────

@router.get("/scenes")
async def list_scenes() -> list[dict]:
    return await _service.list_scenes()


@router.post("/scenes", status_code=201)
async def create_scene(body: SceneCreate) -> dict:
    return await _service.create_scene(body.model_dump())


@router.post("/scenes/{scene_id}/activate")
async def activate_scene(scene_id: str) -> dict:
    return await _service.activate_scene(scene_id)
