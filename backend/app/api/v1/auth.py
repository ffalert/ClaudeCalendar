from __future__ import annotations

import structlog
from fastapi import APIRouter, Query

from app.db.repositories.settings_repo import SettingsRepository
from app.integrations.google.auth import build_auth_url, exchange_code, revoke_token

router = APIRouter(prefix="/auth", tags=["auth"])
logger = structlog.get_logger()

_settings_repo = SettingsRepository()


@router.get("/google/authorize")
async def google_authorize() -> dict:
    url = build_auth_url()
    return {"authorize_url": url}


@router.get("/google/callback")
async def google_callback(code: str = Query(...)) -> dict:
    tokens = await exchange_code(code)
    await _settings_repo.upsert(
        key="google_tokens",
        value=tokens,
        category="auth",
        description="Google OAuth tokens",
    )
    logger.info("google_oauth_connected")
    return {"message": "Google account connected successfully"}


@router.get("/google/status")
async def google_status() -> dict:
    setting = await _settings_repo.get_by_key("google_tokens")
    connected = (
        setting is not None
        and bool(setting.get("value"))
        and bool(setting["value"].get("refresh_token"))
    )
    return {"connected": connected}


@router.post("/google/disconnect")
async def google_disconnect() -> dict:
    setting = await _settings_repo.get_by_key("google_tokens")
    if setting and setting.get("value") and setting["value"].get("access_token"):
        await revoke_token(setting["value"]["access_token"])

    await _settings_repo.upsert(
        key="google_tokens",
        value={},
        category="auth",
        description="Google OAuth tokens",
    )
    logger.info("google_oauth_disconnected")
    return {"message": "Google account disconnected"}
