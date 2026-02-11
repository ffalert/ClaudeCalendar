#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
MODELS_DIR="$ROOT_DIR/voice_models"

mkdir -p "$MODELS_DIR"

echo "=== Downloading Voice Models ==="

# Whisper base.en model for STT
WHISPER_MODEL="$MODELS_DIR/ggml-base.en.bin"
if [ ! -f "$WHISPER_MODEL" ]; then
    echo "Downloading Whisper base.en model..."
    curl -L -o "$WHISPER_MODEL" \
        "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin"
    echo "Whisper model downloaded."
else
    echo "Whisper model already exists, skipping."
fi

# Piper TTS voice model (en_US-lessac-medium)
PIPER_MODEL="$MODELS_DIR/en_US-lessac-medium.onnx"
PIPER_CONFIG="$MODELS_DIR/en_US-lessac-medium.onnx.json"
if [ ! -f "$PIPER_MODEL" ]; then
    echo "Downloading Piper TTS voice model..."
    curl -L -o "$PIPER_MODEL" \
        "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
    curl -L -o "$PIPER_CONFIG" \
        "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json"
    echo "Piper model downloaded."
else
    echo "Piper model already exists, skipping."
fi

# openWakeWord model
OWW_MODEL="$MODELS_DIR/hey_smartcal.tflite"
if [ ! -f "$OWW_MODEL" ]; then
    echo "Note: openWakeWord custom model not yet trained."
    echo "Using default 'hey_jarvis' model as placeholder."
    curl -L -o "$MODELS_DIR/hey_jarvis.tflite" \
        "https://huggingface.co/dscripka/openwakeword/resolve/main/hey_jarvis_v0.1.tflite" 2>/dev/null || echo "Warning: Could not download wake word model. Will need manual setup."
else
    echo "Wake word model already exists, skipping."
fi

echo ""
echo "=== Model download complete ==="
echo "Models stored in: $MODELS_DIR"
