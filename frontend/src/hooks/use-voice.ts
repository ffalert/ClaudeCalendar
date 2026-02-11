'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useVoiceStore } from '@/store/voice-store';
import {
  isAudioSupported,
  getAudioPermission,
  createMediaRecorder,
  playAudioBuffer,
  createAudioContext,
} from '@/lib/utils/audio';

const VOICE_WS_URL =
  process.env.NEXT_PUBLIC_VOICE_WS_URL ||
  process.env.NEXT_PUBLIC_WS_URL ||
  'ws://localhost:8000/ws/voice';

interface VoiceMessage {
  type: 'transcript' | 'response' | 'audio' | 'error' | 'done';
  text?: string;
  is_final?: boolean;
  audio?: string; // base64-encoded audio
  error?: string;
}

export function useVoice() {
  const {
    voiceState,
    transcript,
    response,
    setVoiceState,
    setTranscript,
    setResponse,
    setError,
    clearVoice,
  } = useVoiceStore();

  const wsRef = useRef<WebSocket | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isFinalRef = useRef(false);

  const cleanup = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
  }, []);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      // Handle binary audio data
      if (event.data instanceof Blob || event.data instanceof ArrayBuffer) {
        const data =
          event.data instanceof Blob
            ? event.data.arrayBuffer().then((buf) => playAudioBuffer(buf))
            : playAudioBuffer(event.data);

        setVoiceState('speaking');
        data.then(() => {
          // After playback finishes, go back to idle
          if (useVoiceStore.getState().voiceState === 'speaking') {
            setVoiceState('idle');
          }
        });
        return;
      }

      // Handle JSON messages
      try {
        const msg: VoiceMessage = JSON.parse(event.data);

        switch (msg.type) {
          case 'transcript':
            isFinalRef.current = !!msg.is_final;
            setTranscript(msg.text || '');
            if (msg.is_final) {
              setVoiceState('processing');
            }
            break;

          case 'response':
            setResponse(msg.text || '');
            break;

          case 'audio':
            if (msg.audio) {
              setVoiceState('speaking');
              const binary = Uint8Array.from(atob(msg.audio), (c) => c.charCodeAt(0));
              playAudioBuffer(binary.buffer).then(() => {
                if (useVoiceStore.getState().voiceState === 'speaking') {
                  setVoiceState('idle');
                }
              });
            }
            break;

          case 'done':
            // Interaction complete — stay speaking if audio is playing, otherwise idle
            if (useVoiceStore.getState().voiceState !== 'speaking') {
              setVoiceState('idle');
            }
            break;

          case 'error':
            setError(msg.error || 'Voice error');
            setVoiceState('error');
            setTimeout(() => clearVoice(), 3000);
            break;
        }
      } catch {
        // Non-JSON message, ignore
      }
    },
    [setVoiceState, setTranscript, setResponse, setError, clearVoice]
  );

  const startListening = useCallback(async () => {
    if (!isAudioSupported()) {
      setError('Voice is not supported in this browser');
      return;
    }

    // Reset state
    clearVoice();
    setVoiceState('listening');

    try {
      // Ensure audio context is resumed (browser policy)
      createAudioContext();

      // Get microphone
      const stream = await getAudioPermission();
      streamRef.current = stream;

      // Open voice WebSocket
      const ws = new WebSocket(VOICE_WS_URL);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        // Start recording and stream audio chunks
        const recorder = createMediaRecorder(stream, (data: Blob) => {
          if (ws.readyState === WebSocket.OPEN) {
            // Send audio as binary
            data.arrayBuffer().then((buf) => ws.send(buf));
          }
        });
        recorderRef.current = recorder;
      };

      ws.onmessage = handleMessage;

      ws.onerror = () => {
        setError('Voice connection failed');
        setVoiceState('error');
        cleanup();
        setTimeout(() => clearVoice(), 3000);
      };

      ws.onclose = () => {
        // Stop recording when server closes
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      };
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone permission denied'
          : 'Failed to start voice';
      setError(message);
      setVoiceState('error');
      cleanup();
      setTimeout(() => clearVoice(), 3000);
    }
  }, [setVoiceState, setError, clearVoice, handleMessage, cleanup]);

  const stopListening = useCallback(() => {
    // Send stop signal to backend
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'stop' }));
    }

    // Stop the recorder (websocket stays open for response)
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    const currentState = useVoiceStore.getState().voiceState;
    if (currentState === 'listening') {
      setVoiceState('processing');
    }
  }, [setVoiceState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    voiceState,
    transcript,
    response,
    isFinal: isFinalRef.current,
    startListening,
    stopListening,
    cancel: useCallback(() => {
      cleanup();
      clearVoice();
    }, [cleanup, clearVoice]),
    isSupported: typeof window !== 'undefined' ? isAudioSupported() : false,
  };
}
