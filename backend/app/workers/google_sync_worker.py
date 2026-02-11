from __future__ import annotations

import asyncio

import structlog

from app.db.repositories.settings_repo import SettingsRepository
from app.services.google_sync import GoogleSyncService

logger = structlog.get_logger()

DEFAULT_INTERVAL = 60  # seconds
MAX_BACKOFF = 300  # 5 minutes


class GoogleSyncWorker:
    def __init__(self) -> None:
        self._sync_service = GoogleSyncService()
        self._settings_repo = SettingsRepository()
        self._running = False
        self._consecutive_errors = 0

    async def start(self) -> None:
        self._running = True
        logger.info("google_sync_worker_started")

        while self._running:
            interval = await self._get_interval()

            try:
                # Check if Google is connected before syncing
                setting = await self._settings_repo.get_by_key("google_tokens")
                if not setting or not setting.get("value") or not setting["value"].get("refresh_token"):
                    await asyncio.sleep(interval)
                    continue

                stats = await self._sync_service.sync_events()
                self._consecutive_errors = 0
                logger.info("google_sync_completed", **stats)

            except Exception:
                self._consecutive_errors += 1
                backoff = min(
                    interval * (2 ** self._consecutive_errors),
                    MAX_BACKOFF,
                )
                logger.exception(
                    "google_sync_failed",
                    consecutive_errors=self._consecutive_errors,
                    backoff=backoff,
                )
                await asyncio.sleep(backoff)
                continue

            await asyncio.sleep(interval)

    async def stop(self) -> None:
        self._running = False
        logger.info("google_sync_worker_stopped")

    async def _get_interval(self) -> int:
        setting = await self._settings_repo.get_by_key("google_sync_interval")
        if setting and setting.get("value"):
            try:
                return int(setting["value"])
            except (ValueError, TypeError):
                pass
        return DEFAULT_INTERVAL
