from __future__ import annotations

import asyncio
from typing import Annotated

import structlog
from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import Response

from app.config import settings

logger = structlog.get_logger()

router = APIRouter(prefix="/voice", tags=["voice"])


def _get_pipeline(request: Request):
    """Get the voice pipeline from app.state, set during lifespan."""
    if hasattr(request.app.state, "voice_worker"):
        return request.app.state.voice_worker.pipeline
    return None


@router.get("/")
async def voice_status(request: Request) -> dict:
    pipeline = _get_pipeline(request)
    if not pipeline:
        return {"status": "not_loaded", "state": "unavailable", "components": {}}
    return {
        "status": "ready" if pipeline.is_ready else "not_initialized",
        "state": pipeline.state,
        "components": pipeline.component_status,
    }


@router.post("/transcribe")
async def transcribe_audio(
    request: Request,
    audio: Annotated[UploadFile, File(description="Audio file (PCM int16, 16kHz)")],
    sample_rate: Annotated[int, Form()] = 16000,
) -> dict:
    pipeline = _get_pipeline(request)
    if not pipeline or not pipeline.is_ready:
        return {"error": "Voice pipeline not initialized", "transcript": ""}

    audio_bytes = await audio.read()
    if not audio_bytes:
        return {"error": "Empty audio data", "transcript": ""}

    if pipeline._stt is None:
        return {"error": "STT model not loaded", "transcript": ""}

    transcript = await asyncio.to_thread(pipeline._stt.transcribe, audio_bytes, sample_rate)
    return {"transcript": transcript}


@router.post("/synthesize")
async def synthesize_speech(
    request: Request,
    text: Annotated[str, Form(description="Text to synthesize")],
) -> Response:
    pipeline = _get_pipeline(request)
    if not pipeline or not pipeline.is_ready or pipeline._tts is None:
        return Response(content=b"", media_type="application/octet-stream", status_code=503)

    audio_bytes = await pipeline._tts.synthesize(text)
    return Response(
        content=audio_bytes,
        media_type="audio/raw",
        headers={
            "X-Sample-Rate": "22050",
            "X-Sample-Width": "2",
            "X-Channels": "1",
        },
    )


@router.get("/models")
async def list_models(request: Request) -> dict:
    pipeline = _get_pipeline(request)
    if not pipeline:
        return {"models": {}}

    return {
        "models": {
            "whisper": {
                "path": settings.whisper_model_path,
                "loaded": pipeline._stt is not None and pipeline._stt._model is not None,
            },
            "piper": {
                "path": settings.piper_model_path,
                "loaded": pipeline._tts is not None
                and pipeline._tts._piper_binary is not None,
            },
            "wake_word": {
                "path": settings.wake_word_model_path,
                "loaded": pipeline._wake_word is not None
                and pipeline._wake_word._model is not None,
            },
            "vad": {
                "loaded": pipeline._vad is not None and pipeline._vad._model is not None,
            },
        }
    }
