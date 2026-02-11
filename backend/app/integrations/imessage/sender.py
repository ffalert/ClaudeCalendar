from __future__ import annotations

import asyncio
import shlex
import sys

import structlog

from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger()


async def send_imessage(to: str, message: str) -> None:
    """Send an iMessage via AppleScript (macOS only)."""
    if sys.platform != "darwin":
        logger.warning("imessage_skipped", reason="not macOS")
        raise ExternalServiceError("iMessage is only supported on macOS")

    escaped_message = message.replace("\\", "\\\\").replace('"', '\\"')
    escaped_to = to.replace("\\", "\\\\").replace('"', '\\"')

    script = (
        f'tell application "Messages"\n'
        f'    set targetBuddy to buddy "{escaped_to}" of service "iMessage"\n'
        f'    send "{escaped_message}" to targetBuddy\n'
        f"end tell"
    )

    proc = await asyncio.create_subprocess_exec(
        "osascript", "-e", script,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    if proc.returncode != 0:
        error = stderr.decode().strip()
        logger.error("imessage_send_failed", to=to, error=error)
        raise ExternalServiceError(f"iMessage send failed: {error}")

    logger.info("imessage_sent", to=to)


async def check_imessage_available() -> bool:
    if sys.platform != "darwin":
        return False
    try:
        proc = await asyncio.create_subprocess_exec(
            "osascript", "-e", 'tell application "System Events" to (name of processes) contains "Messages"',
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, _ = await proc.communicate()
        return "true" in stdout.decode().lower()
    except Exception:
        return False
