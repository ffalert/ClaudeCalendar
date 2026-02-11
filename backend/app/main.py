from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router, ws_router
from app.config import settings
from app.core.exceptions import SmartCalError, smartcal_exception_handler
from app.core.logging import setup_logging

logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    setup_logging(settings.log_level)
    logger.info("smartcal_starting", host=settings.host, port=settings.port)

    workers: list[Any] = []
    tasks: list[asyncio.Task] = []

    # ── Voice worker (optional — requires voice deps) ─────
    try:
        from app.workers.voice_worker import VoiceWorker

        voice_worker = VoiceWorker()
        await voice_worker.start()
        workers.append(voice_worker)
        app.state.voice_worker = voice_worker
        logger.info("worker_started", worker="voice")
    except ImportError:
        logger.info("worker_skipped", worker="voice", reason="voice dependencies not installed")
    except Exception:
        logger.exception("worker_start_failed", worker="voice")

    # ── Google Calendar sync worker ───────────────────────
    try:
        from app.workers.google_sync_worker import GoogleSyncWorker

        google_sync = GoogleSyncWorker()
        workers.append(google_sync)
        tasks.append(asyncio.create_task(google_sync.start()))
        app.state.google_sync_worker = google_sync
        logger.info("worker_started", worker="google_sync")
    except Exception:
        logger.exception("worker_start_failed", worker="google_sync")

    # ── Alert evaluator worker ────────────────────────────
    try:
        from app.workers.alert_worker import AlertWorker

        alert_worker = AlertWorker(interval_seconds=30)
        await alert_worker.start()
        workers.append(alert_worker)
        app.state.alert_worker = alert_worker
        logger.info("worker_started", worker="alert")
    except Exception:
        logger.exception("worker_start_failed", worker="alert")

    # ── Agent scheduler worker ────────────────────────────
    try:
        from app.workers.agent_scheduler import AgentSchedulerWorker

        scheduler = AgentSchedulerWorker(check_interval=30)
        workers.append(scheduler)
        tasks.append(asyncio.create_task(scheduler.start()))
        app.state.agent_scheduler = scheduler
        logger.info("worker_started", worker="agent_scheduler")
    except ImportError:
        logger.warning("worker_skipped", worker="agent_scheduler", reason="not available")
    except Exception:
        logger.exception("worker_start_failed", worker="agent_scheduler")

    # ── Wire voice audio stream handler ───────────────────
    if hasattr(app.state, "voice_worker"):
        try:
            from app.voice.audio_stream import AudioStreamHandler

            app.state.audio_stream_handler = AudioStreamHandler(
                app.state.voice_worker.pipeline
            )
        except Exception:
            logger.exception("audio_stream_handler_init_failed")

    logger.info("smartcal_ready", workers=len(workers))

    yield

    # ── Shutdown all workers in reverse order ─────────────
    for worker in reversed(workers):
        try:
            await worker.stop()
        except Exception:
            logger.exception("worker_stop_failed", worker=type(worker).__name__)

    for task in tasks:
        if not task.done():
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass

    logger.info("smartcal_stopped")


def create_app() -> FastAPI:
    app = FastAPI(
        title="SmartCal",
        description="AI Calendar & Home Hub",
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins.split(","),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.add_exception_handler(SmartCalError, smartcal_exception_handler)

    # ── Health check ──────────────────────────────────────

    @app.get("/health")
    async def health_check() -> dict:
        from app.core.websocket_manager import manager

        voice_ready = False
        voice_components: dict[str, bool] = {}
        if hasattr(app.state, "voice_worker"):
            pipeline = app.state.voice_worker.pipeline
            voice_ready = pipeline.is_ready
            if voice_ready:
                voice_components = pipeline.component_status

        audio_sessions = 0
        if hasattr(app.state, "audio_stream_handler"):
            audio_sessions = app.state.audio_stream_handler.active_session_count

        workers_status = {
            "voice": voice_ready,
            "google_sync": hasattr(app.state, "google_sync_worker"),
            "alerts": hasattr(app.state, "alert_worker"),
            "agent_scheduler": hasattr(app.state, "agent_scheduler"),
        }

        db_ok = True
        try:
            from app.db.client import get_supabase

            get_supabase()
        except Exception:
            db_ok = False

        return {
            "status": "healthy" if db_ok else "degraded",
            "service": "smartcal",
            "version": "0.1.0",
            "workers": workers_status,
            "voice_components": voice_components,
            "websocket_connections": len(manager._connections),
            "voice_audio_sessions": audio_sessions,
            "database": "connected" if db_ok else "disconnected",
        }

    # ── Voice audio WebSocket stream ──────────────────────

    import uuid

    from fastapi import WebSocket as WS

    @app.websocket("/api/v1/voice/stream")
    async def voice_audio_stream(websocket: WS) -> None:
        if not hasattr(app.state, "audio_stream_handler"):
            await websocket.close(code=1013, reason="Voice pipeline not available")
            return
        client_id = str(uuid.uuid4())
        await app.state.audio_stream_handler.handle_connection(websocket, client_id)

    # ── Routes ────────────────────────────────────────────

    app.include_router(api_router, prefix="/api/v1")
    app.include_router(ws_router, prefix="/api/v1")

    return app


app = create_app()
