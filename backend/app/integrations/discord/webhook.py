from __future__ import annotations

from typing import Any

import httpx
import structlog

from app.config import settings
from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger()


async def send_webhook(
    content: str,
    username: str = "SmartCal",
    embeds: list[dict[str, Any]] | None = None,
    webhook_url: str | None = None,
) -> None:
    url = webhook_url or settings.discord_webhook_url
    if not url:
        logger.warning("discord_webhook_skipped", reason="no webhook URL configured")
        return

    payload: dict[str, Any] = {"username": username, "content": content}
    if embeds:
        payload["embeds"] = embeds

    async with httpx.AsyncClient() as client:
        resp = await client.post(url, json=payload)
    if resp.status_code not in (200, 204):
        logger.error("discord_webhook_failed", status=resp.status_code, body=resp.text)
        raise ExternalServiceError(f"Discord webhook failed: {resp.status_code}")

    logger.info("discord_webhook_sent")


async def send_notification(
    title: str,
    message: str,
    color: int = 0x3B82F6,
    webhook_url: str | None = None,
) -> None:
    embed = {
        "title": title,
        "description": message,
        "color": color,
    }
    await send_webhook(content="", embeds=[embed], webhook_url=webhook_url)


async def send_alert(
    alert_name: str,
    condition_snapshot: dict[str, Any] | None = None,
    channels_used: list[str] | None = None,
    webhook_url: str | None = None,
) -> None:
    fields = []
    if condition_snapshot:
        for key, value in condition_snapshot.items():
            fields.append({"name": key, "value": str(value), "inline": True})
    if channels_used:
        fields.append({
            "name": "Channels",
            "value": ", ".join(channels_used),
            "inline": False,
        })

    embed: dict[str, Any] = {
        "title": f"Alert: {alert_name}",
        "color": 0xEF4444,
    }
    if fields:
        embed["fields"] = fields

    await send_webhook(content="", embeds=[embed], webhook_url=webhook_url)
