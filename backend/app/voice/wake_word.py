from __future__ import annotations

import structlog
import numpy as np

logger = structlog.get_logger()


class WakeWordDetector:
    """openWakeWord wrapper for wake word detection."""

    def __init__(self, model_path: str) -> None:
        self._model_path = model_path
        self._model = None
        self._threshold = 0.5

    def load(self) -> None:
        """Load the wake word model."""
        try:
            from openwakeword.model import Model

            self._model = Model(wakeword_models=[self._model_path])
            logger.info("wake_word_loaded", model=self._model_path)
        except ImportError:
            logger.warning("openwakeword_not_installed", msg="Wake word detection disabled")
        except Exception:
            logger.exception("wake_word_load_error")

    def detect(self, audio_chunk: np.ndarray) -> bool:
        """Check if wake word is present in audio chunk.

        Args:
            audio_chunk: numpy array of int16 audio samples at 16kHz.

        Returns:
            True if wake word detected above threshold.
        """
        if self._model is None:
            return False

        prediction = self._model.predict(audio_chunk)
        for scores in prediction.values():
            if any(
                s > self._threshold
                for s in (scores if isinstance(scores, list) else [scores])
            ):
                logger.info("wake_word_detected")
                return True
        return False

    def reset(self) -> None:
        """Reset detection state."""
        if self._model:
            self._model.reset()
