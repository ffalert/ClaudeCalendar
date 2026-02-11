from __future__ import annotations

import asyncio

import structlog

from app.voice.pipeline import VoicePipeline

logger = structlog.get_logger()


class VoiceWorker:
    """Background worker managing the voice pipeline lifecycle."""

    def __init__(self) -> None:
        self._pipeline = VoicePipeline()
        self._task: asyncio.Task | None = None

    async def start(self) -> None:
        """Initialize and start the voice pipeline."""
        logger.info("voice_worker_starting")
        await self._pipeline.initialize()
        if self._pipeline.is_ready:
            logger.info("voice_worker_ready")
        else:
            logger.warning(
                "voice_worker_degraded", msg="Some voice components failed to load"
            )

    async def stop(self) -> None:
        """Stop the voice pipeline."""
        logger.info("voice_worker_stopping")
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        await self._pipeline.shutdown()

    @property
    def pipeline(self) -> VoicePipeline:
        return self._pipeline
