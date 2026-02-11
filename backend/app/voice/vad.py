from __future__ import annotations

import numpy as np
import structlog

logger = structlog.get_logger()


class VoiceActivityDetector:
    """Silero VAD wrapper for detecting speech and end-of-speech."""

    def __init__(self) -> None:
        self._model = None
        self._is_speaking = False
        self._silence_frames = 0
        self._silence_threshold = 30  # ~960ms at 32ms per frame
        self._speech_threshold = 0.5

    def load(self) -> None:
        """Load Silero VAD model."""
        try:
            import torch

            model, _utils = torch.hub.load(
                repo_or_dir="snakers4/silero-vad",
                model="silero_vad",
                force_reload=False,
                trust_repo=True,
            )
            self._model = model
            logger.info("silero_vad_loaded")
        except ImportError:
            logger.warning("torch_not_installed", msg="VAD disabled")
        except Exception:
            logger.exception("vad_load_error")

    def process_chunk(
        self, audio_chunk: np.ndarray, sample_rate: int = 16000
    ) -> dict[str, bool]:
        """Process audio chunk and return VAD state.

        Args:
            audio_chunk: numpy float32 array of audio samples.
            sample_rate: audio sample rate.

        Returns:
            Dict with is_speech and end_of_speech booleans.
        """
        if self._model is None:
            return {"is_speech": False, "end_of_speech": False}

        import torch

        tensor = torch.from_numpy(audio_chunk).float()
        confidence = self._model(tensor, sample_rate).item()

        is_speech = confidence > self._speech_threshold

        if is_speech:
            self._is_speaking = True
            self._silence_frames = 0
        elif self._is_speaking:
            self._silence_frames += 1

        end_of_speech = self._is_speaking and self._silence_frames >= self._silence_threshold

        if end_of_speech:
            self.reset()

        return {"is_speech": is_speech, "end_of_speech": end_of_speech}

    def reset(self) -> None:
        """Reset VAD state."""
        self._is_speaking = False
        self._silence_frames = 0
        if self._model is not None:
            self._model.reset_states()
