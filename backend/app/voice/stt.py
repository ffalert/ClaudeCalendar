from __future__ import annotations

import time

import numpy as np
import structlog

logger = structlog.get_logger()


class SpeechToText:
    """Whisper.cpp wrapper for speech-to-text."""

    def __init__(self, model_path: str) -> None:
        self._model_path = model_path
        self._model = None

    def load(self) -> None:
        """Load the Whisper model."""
        try:
            from pywhispercpp.model import Model

            self._model = Model(self._model_path, n_threads=4)
            logger.info("whisper_loaded", model=self._model_path)
        except ImportError:
            logger.warning("pywhispercpp_not_installed", msg="STT disabled")
        except Exception:
            logger.exception("whisper_load_error")

    def transcribe(self, audio_data: bytes, sample_rate: int = 16000) -> str:
        """Transcribe audio bytes to text.

        Args:
            audio_data: raw PCM int16 audio bytes at given sample_rate.
            sample_rate: audio sample rate (default 16kHz).

        Returns:
            Transcribed text string.
        """
        if self._model is None:
            return ""

        start = time.perf_counter()

        audio_np = np.frombuffer(audio_data, dtype=np.int16).astype(np.float32) / 32768.0

        segments = self._model.transcribe(audio_np)
        text = " ".join(seg.text.strip() for seg in segments).strip()

        elapsed_ms = (time.perf_counter() - start) * 1000
        logger.info("stt_complete", text=text[:100], duration_ms=round(elapsed_ms))
        return text
