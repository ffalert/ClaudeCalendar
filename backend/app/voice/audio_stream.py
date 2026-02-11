from __future__ import annotations

import json
from typing import TYPE_CHECKING

import structlog
from fastapi import WebSocket

if TYPE_CHECKING:
    from app.voice.pipeline import VoicePipeline

logger = structlog.get_logger()


class AudioStreamHandler:
    """Handles WebSocket audio streaming from the Pi browser."""

    def __init__(self, pipeline: VoicePipeline) -> None:
        self._pipeline = pipeline
        self._active_connections: dict[str, WebSocket] = {}

    async def handle_connection(self, websocket: WebSocket, client_id: str) -> None:
        """Handle a voice WebSocket connection."""
        await websocket.accept()
        self._active_connections[client_id] = websocket
        logger.info("audio_stream_connected", client_id=client_id)

        try:
            while True:
                data = await websocket.receive()

                if "bytes" in data:
                    result = await self._pipeline.process_audio_chunk(data["bytes"])

                    if result.get("audio_response"):
                        await websocket.send_bytes(result["audio_response"])

                    state_msg = {k: v for k, v in result.items() if k != "audio_response"}
                    if state_msg:
                        await websocket.send_json(state_msg)

                elif "text" in data:
                    msg = json.loads(data["text"])
                    if msg.get("type") == "wake_word_detected":
                        logger.info("browser_wake_word", client_id=client_id)
                        self._pipeline.set_listening(True)
                        await websocket.send_json({"state": "listening"})

        except Exception:
            logger.info("audio_stream_disconnected", client_id=client_id)
        finally:
            self._active_connections.pop(client_id, None)

    @property
    def active_session_count(self) -> int:
        return len(self._active_connections)
