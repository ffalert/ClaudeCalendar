from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import (
    agents,
    alerts,
    auth,
    calendar,
    productivity,
    scheduler,
    settings,
    smarthome,
    voice,
    websocket,
)

api_router = APIRouter()

api_router.include_router(calendar.router)
api_router.include_router(agents.router)
api_router.include_router(alerts.router)
api_router.include_router(smarthome.router)
api_router.include_router(voice.router)
api_router.include_router(scheduler.router)
api_router.include_router(productivity.router)
api_router.include_router(settings.router)
api_router.include_router(auth.router)

ws_router = websocket.router
