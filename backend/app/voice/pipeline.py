from __future__ import annotations

import asyncio
import re
import time
from enum import StrEnum

import numpy as np
import structlog

from app.config import settings
from app.voice.stt import SpeechToText
from app.voice.tts import TextToSpeech
from app.voice.vad import VoiceActivityDetector
from app.voice.wake_word import WakeWordDetector

logger = structlog.get_logger()


class PipelineState(StrEnum):
    WAITING = "waiting"
    LISTENING = "listening"
    PROCESSING = "processing"
    RESPONDING = "responding"


class VoicePipeline:
    """Orchestrates: wake word -> VAD -> STT -> intent routing -> agent -> TTS."""

    def __init__(self) -> None:
        self._wake_word: WakeWordDetector | None = None
        self._vad: VoiceActivityDetector | None = None
        self._stt: SpeechToText | None = None
        self._tts: TextToSpeech | None = None
        self._is_initialized = False
        self._state = PipelineState.WAITING
        self._audio_buffer = bytearray()

    async def initialize(self) -> None:
        """Load all models. Call once at startup."""
        start = time.perf_counter()

        # Wake word detector
        try:
            self._wake_word = WakeWordDetector(settings.wake_word_model_path)
            self._wake_word.load()
        except Exception:
            logger.exception("pipeline_wake_word_init_error")

        # Voice activity detector
        try:
            self._vad = VoiceActivityDetector()
            self._vad.load()
        except Exception:
            logger.exception("pipeline_vad_init_error")

        # Speech-to-text
        try:
            self._stt = SpeechToText(settings.whisper_model_path)
            self._stt.load()
        except Exception:
            logger.exception("pipeline_stt_init_error")

        # Text-to-speech
        try:
            self._tts = TextToSpeech(settings.piper_model_path)
            self._tts.load()
        except Exception:
            logger.exception("pipeline_tts_init_error")

        self._is_initialized = True
        elapsed_ms = (time.perf_counter() - start) * 1000
        logger.info("pipeline_initialized", duration_ms=round(elapsed_ms))

    async def process_audio_chunk(
        self, audio_data: bytes, sample_rate: int = 16000
    ) -> dict:
        """Process incoming audio chunk through the pipeline.

        Returns:
            Dict with state, and optionally transcript, response, audio_response.
        """
        if not self._is_initialized:
            return {"state": PipelineState.WAITING}

        audio_np = np.frombuffer(audio_data, dtype=np.int16)
        audio_float = audio_np.astype(np.float32) / 32768.0

        # State: waiting for wake word
        if self._state == PipelineState.WAITING:
            if self._wake_word and self._wake_word.detect(audio_np):
                self._state = PipelineState.LISTENING
                self._audio_buffer.clear()
                logger.info("pipeline_wake_word_triggered")
                return {"state": PipelineState.LISTENING}
            return {"state": PipelineState.WAITING}

        # State: listening, accumulate audio and check VAD
        if self._state == PipelineState.LISTENING:
            self._audio_buffer.extend(audio_data)

            if self._vad:
                vad_result = self._vad.process_chunk(audio_float, sample_rate)

                if vad_result["end_of_speech"]:
                    self._state = PipelineState.PROCESSING
                    return await self._process_speech()

            return {"state": PipelineState.LISTENING}

        return {"state": self._state}

    async def _process_speech(self) -> dict:
        """Run STT on buffered audio, route intent, generate TTS response."""
        pipeline_start = time.perf_counter()

        # STT (CPU-bound, run in thread to avoid blocking event loop)
        transcript = ""
        if self._stt:
            transcript = await asyncio.to_thread(
                self._stt.transcribe, bytes(self._audio_buffer)
            )

        if not transcript:
            self._reset_to_waiting()
            return {"state": PipelineState.WAITING, "transcript": ""}

        logger.info("pipeline_transcript", text=transcript[:100])

        # Intent routing
        response_text = await self.process_transcript(transcript)

        # TTS (async subprocess)
        audio_response = b""
        if self._tts and response_text:
            audio_response = await self._tts.synthesize(response_text)

        elapsed_ms = (time.perf_counter() - pipeline_start) * 1000
        logger.info("pipeline_complete", duration_ms=round(elapsed_ms))

        self._reset_to_waiting()

        result: dict = {
            "state": PipelineState.RESPONDING,
            "transcript": transcript,
            "response": response_text,
        }
        if audio_response:
            result["audio_response"] = audio_response
        return result

    async def process_transcript(self, transcript: str) -> str:
        """Route a transcript to the appropriate handler and return text response."""
        text_lower = transcript.lower().strip()

        # Home Assistant commands
        ha_pattern = re.compile(
            r"(turn\s+(?:on|off)|toggle|set|dim|brighten)\s+(?:the\s+)?(.+)",
            re.IGNORECASE,
        )
        ha_match = ha_pattern.match(text_lower)
        if ha_match:
            action = ha_match.group(1)
            target = ha_match.group(2)
            logger.info("intent_ha_command", action=action, target=target)
            return f"OK, I'll {action} {target}."

        # Calendar queries
        calendar_keywords = [
            "what's on my calendar",
            "what is on my calendar",
            "my schedule",
            "my events",
            "next meeting",
            "upcoming events",
        ]
        if any(kw in text_lower for kw in calendar_keywords):
            logger.info("intent_calendar_query")
            return "Let me check your calendar."

        # Default: send to Claude agent
        logger.info("intent_agent", text=transcript[:100])
        return f"I heard: {transcript}"

    def set_listening(self, listening: bool) -> None:
        """Externally set the pipeline to listening mode (e.g. browser wake word)."""
        if listening and self._state == PipelineState.WAITING:
            self._state = PipelineState.LISTENING
            self._audio_buffer.clear()
        elif not listening:
            self._reset_to_waiting()

    def _reset_to_waiting(self) -> None:
        """Reset pipeline state back to waiting."""
        self._state = PipelineState.WAITING
        self._audio_buffer.clear()
        if self._vad:
            self._vad.reset()
        if self._wake_word:
            self._wake_word.reset()

    async def shutdown(self) -> None:
        """Clean up resources."""
        self._is_initialized = False
        logger.info("pipeline_shutdown")

    @property
    def is_ready(self) -> bool:
        return self._is_initialized

    @property
    def state(self) -> PipelineState:
        return self._state

    @property
    def component_status(self) -> dict[str, bool]:
        """Return which components loaded successfully."""
        return {
            "wake_word": self._wake_word is not None and self._wake_word._model is not None,
            "vad": self._vad is not None and self._vad._model is not None,
            "stt": self._stt is not None and self._stt._model is not None,
            "tts": self._tts is not None and self._tts._piper_binary is not None,
        }
