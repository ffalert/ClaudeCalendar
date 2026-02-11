from __future__ import annotations

from typing import Any
from urllib.parse import urlencode

import httpx
import structlog

from app.config import settings
from app.core.exceptions import AuthenticationError, ExternalServiceError

logger = structlog.get_logger()

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"

CALENDAR_SCOPES = [
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.events",
]


def build_auth_url(state: str | None = None) -> str:
    params = {
        "client_id": settings.google_client_id,
        "redirect_uri": settings.google_redirect_uri,
        "response_type": "code",
        "scope": " ".join(CALENDAR_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
    }
    if state:
        params["state"] = state
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


async def exchange_code(code: str) -> dict[str, Any]:
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": settings.google_redirect_uri,
            },
        )
    if resp.status_code != 200:
        logger.error("google_token_exchange_failed", status=resp.status_code, body=resp.text)
        raise AuthenticationError("Failed to exchange Google auth code")
    return resp.json()


async def refresh_access_token(refresh_token: str) -> dict[str, Any]:
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.google_client_id,
                "client_secret": settings.google_client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
        )
    if resp.status_code != 200:
        logger.error("google_token_refresh_failed", status=resp.status_code, body=resp.text)
        raise AuthenticationError("Failed to refresh Google access token")
    return resp.json()


async def revoke_token(token: str) -> None:
    async with httpx.AsyncClient() as client:
        resp = await client.post(GOOGLE_REVOKE_URL, params={"token": token})
    if resp.status_code != 200:
        logger.warning("google_token_revoke_failed", status=resp.status_code)
