from __future__ import annotations

import asyncio
import re
import shutil
import time
from collections.abc import AsyncIterator

import structlog

logger = structlog.get_logger()


class TextToSpeech:
    """Piper TTS wrapper for text-to-speech with sentence-level streaming."""

    def __init__(self, model_path: str) -> None:
        self._model_path = model_path
        self._piper_binary: str | None = None

    def load(self) -> None:
        """Verify Piper is available."""
        self._piper_binary = shutil.which("piper")
        if self._piper_binary:
            logger.info("piper_found", binary=self._piper_binary)
        else:
            logger.warning("piper_not_found", msg="TTS disabled. Install piper-tts.")

    async def synthesize(self, text: str) -> bytes:
        """Convert text to raw PCM audio bytes using Piper.

        Returns:
            Raw PCM int16 mono 22050Hz audio bytes (no WAV header).
        """
        if not self._piper_binary:
            return b""

        start = time.perf_counter()
        try:
            proc = await asyncio.create_subprocess_exec(
                self._piper_binary,
                "--model",
                self._model_path,
                "--output-raw",
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            stdout, _stderr = await asyncio.wait_for(
                proc.communicate(input=text.encode("utf-8")),
                timeout=30,
            )
            elapsed_ms = (time.perf_counter() - start) * 1000
            logger.info(
                "tts_complete",
                text_len=len(text),
                audio_bytes=len(stdout),
                duration_ms=round(elapsed_ms),
            )
            return stdout
        except asyncio.TimeoutError:
            logger.error("tts_timeout", text=text[:50])
            proc.kill()
            await proc.wait()
            return b""
        except Exception:
            logger.exception("tts_error")
            return b""

    async def synthesize_streaming(self, text: str) -> AsyncIterator[bytes]:
        """Yield audio chunks sentence by sentence for lower latency."""
        sentences = re.split(r"(?<=[.!?])\s+", text)
        for sentence in sentences:
            sentence = sentence.strip()
            if sentence:
                audio = await self.synthesize(sentence)
                if audio:
                    yield audio
