from __future__ import annotations

from typing import Any

import structlog

from app.core.events import EventType, event_bus
from app.core.websocket_manager import manager
from app.db.repositories.notification_repo import NotificationRepository
from app.integrations.discord.webhook import send_notification as discord_notify
from app.integrations.imessage.sender import send_imessage

logger = structlog.get_logger()


class NotificationService:
    def __init__(self) -> None:
        self._repo = NotificationRepository()

    async def create(
        self,
        type: str,
        title: str,
        message: str,
        source: str,
        source_id: str | None = None,
        action_url: str | None = None,
        channels: list[str] | None = None,
    ) -> dict[str, Any]:
        notification = await self._repo.create({
            "type": type,
            "title": title,
            "message": message,
            "source": source,
            "source_id": source_id,
            "action_url": action_url,
        })

        # Always push to screen via WebSocket
        await manager.broadcast_event("notification", notification)
        await event_bus.publish(EventType.NOTIFICATION_CREATED, notification)

        # Fan out to external channels
        send_channels = channels or ["screen"]
        for channel in send_channels:
            if channel == "screen":
                continue  # already pushed via WS above
            await self._dispatch_channel(channel, title, message)

        logger.info(
            "notification_created",
            notification_id=notification["id"],
            channels=send_channels,
        )
        return notification

    async def _dispatch_channel(self, channel: str, title: str, message: str) -> None:
        try:
            if channel == "discord":
                await discord_notify(title=title, message=message)
            elif channel == "imessage":
                # iMessage requires a recipient; use a configured default
                from app.db.repositories.settings_repo import SettingsRepository

                settings_repo = SettingsRepository()
                setting = await settings_repo.get_by_key("imessage_default_recipient")
                if setting and setting.get("value"):
                    await send_imessage(to=setting["value"], message=f"{title}: {message}")
                else:
                    logger.warning("imessage_no_recipient", title=title)
            else:
                logger.warning("notification_unknown_channel", channel=channel)
        except Exception:
            logger.exception("notification_dispatch_failed", channel=channel, title=title)

    async def list(
        self,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        return await self._repo.list(unread_only=unread_only, limit=limit, offset=offset)

    async def mark_read(self, notification_id: str) -> dict:
        return await self._repo.mark_read(notification_id)

    async def mark_all_read(self) -> None:
        await self._repo.mark_all_read()

    async def count_unread(self) -> int:
        return await self._repo.count_unread()
