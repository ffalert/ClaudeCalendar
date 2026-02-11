from __future__ import annotations

from fastapi import APIRouter

from app.db.repositories.settings_repo import SettingsRepository
from app.models.common import MessageResponse
from app.models.settings import SettingResponse, SettingUpdate

router = APIRouter(prefix="/settings", tags=["settings"])

_repo = SettingsRepository()


@router.get("/categories")
async def list_categories() -> dict:
    all_settings = await _repo.get_all()
    categories = sorted({s["category"] for s in all_settings})
    return {"categories": categories}


@router.get("/", response_model=list[SettingResponse])
async def list_settings(category: str | None = None) -> list[dict]:
    if category:
        return await _repo.get_by_category(category)
    return await _repo.get_all()


@router.get("/category/{category}", response_model=list[SettingResponse])
async def list_settings_by_category(category: str) -> list[dict]:
    return await _repo.get_by_category(category)


@router.get("/{key}", response_model=SettingResponse)
async def get_setting(key: str) -> dict:
    setting = await _repo.get_by_key(key)
    if not setting:
        from app.core.exceptions import NotFoundError

        raise NotFoundError(f"Setting '{key}' not found")
    return setting


@router.put("/{key}", response_model=SettingResponse)
async def update_setting(key: str, body: SettingUpdate) -> dict:
    return await _repo.upsert(key=key, value=body.value)
