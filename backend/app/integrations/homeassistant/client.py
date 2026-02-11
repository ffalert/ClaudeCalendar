from __future__ import annotations

import asyncio
import json
from typing import Any, Callable, Coroutine

import httpx
import structlog

from app.config import settings
from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger()

EventCallback = Callable[[dict[str, Any]], Coroutine[Any, Any, None]]


class HomeAssistantClient:
    def __init__(self, url: str | None = None, token: str | None = None) -> None:
        self._url = (url or settings.ha_url or "").rstrip("/")
        self._token = token or settings.ha_token or ""
        self._ws: Any = None
        self._msg_id = 0
        self._event_callbacks: list[EventCallback] = []

    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self._token}"}

    # ── REST API ──────────────────────────────────────────────

    async def check_connection(self) -> bool:
        try:
            async with httpx.AsyncClient() as client:
                resp = await client.get(f"{self._url}/api/", headers=self._headers(), timeout=5)
            return resp.status_code == 200
        except Exception:
            return False

    async def get_states(self) -> list[dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{self._url}/api/states", headers=self._headers())
        if resp.status_code != 200:
            raise ExternalServiceError(f"HA get_states failed: {resp.status_code}")
        return resp.json()

    async def get_state(self, entity_id: str) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{self._url}/api/states/{entity_id}", headers=self._headers()
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"HA get_state failed: {resp.status_code}")
        return resp.json()

    async def call_service(
        self, domain: str, service: str, data: dict[str, Any] | None = None
    ) -> list[dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self._url}/api/services/{domain}/{service}",
                headers=self._headers(),
                json=data or {},
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"HA call_service failed: {resp.status_code}")
        return resp.json()

    async def get_services(self) -> list[dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{self._url}/api/services", headers=self._headers())
        if resp.status_code != 200:
            raise ExternalServiceError(f"HA get_services failed: {resp.status_code}")
        return resp.json()

    async def fire_event(self, event_type: str, data: dict[str, Any] | None = None) -> None:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self._url}/api/events/{event_type}",
                headers=self._headers(),
                json=data or {},
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"HA fire_event failed: {resp.status_code}")

    # ── WebSocket API ─────────────────────────────────────────

    async def ws_connect(self) -> None:
        try:
            import websockets
        except ImportError:
            raise ExternalServiceError("websockets package required for HA WebSocket")

        ws_url = self._url.replace("http://", "ws://").replace("https://", "wss://")
        self._ws = await websockets.connect(f"{ws_url}/api/websocket")

        # Wait for auth_required
        msg = json.loads(await self._ws.recv())
        if msg.get("type") != "auth_required":
            raise ExternalServiceError(f"Unexpected HA WS message: {msg}")

        # Authenticate
        await self._ws.send(json.dumps({"type": "auth", "access_token": self._token}))
        msg = json.loads(await self._ws.recv())
        if msg.get("type") != "auth_ok":
            raise ExternalServiceError("HA WebSocket authentication failed")

        logger.info("ha_ws_connected")

    async def ws_subscribe_events(
        self, event_type: str | None = None, callback: EventCallback | None = None
    ) -> int:
        if not self._ws:
            raise ExternalServiceError("WebSocket not connected")
        if callback:
            self._event_callbacks.append(callback)

        self._msg_id += 1
        msg: dict[str, Any] = {"id": self._msg_id, "type": "subscribe_events"}
        if event_type:
            msg["event_type"] = event_type
        await self._ws.send(json.dumps(msg))
        return self._msg_id

    async def ws_listen(self) -> None:
        if not self._ws:
            return
        try:
            async for raw in self._ws:
                msg = json.loads(raw)
                if msg.get("type") == "event":
                    for cb in self._event_callbacks:
                        asyncio.create_task(cb(msg.get("event", {})))
        except Exception:
            logger.warning("ha_ws_disconnected")

    async def ws_close(self) -> None:
        if self._ws:
            await self._ws.close()
            self._ws = None
