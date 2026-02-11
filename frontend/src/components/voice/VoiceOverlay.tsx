'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useVoiceStore } from '@/store/voice-store';
import { TranscriptDisplay } from './TranscriptDisplay';
import { VoiceFeedback } from './VoiceFeedback';

interface VoiceOverlayProps {
  onCancel: () => void;
}

export function VoiceOverlay({ onCancel }: VoiceOverlayProps) {
  const voiceState = useVoiceStore((s) => s.voiceState);
  const transcript = useVoiceStore((s) => s.transcript);
  const response = useVoiceStore((s) => s.response);
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);
  const autoCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isActive = voiceState !== 'idle' && voiceState !== 'error';

  // Animate in/out
  useEffect(() => {
    if (isActive) {
      setVisible(true);
      requestAnimationFrame(() => setAnimating(true));
    } else if (visible) {
      setAnimating(false);
      const timer = setTimeout(() => setVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isActive, visible]);

  // Auto-close after speaking finishes (response is done + state goes idle)
  useEffect(() => {
    if (voiceState === 'idle' && response) {
      autoCloseTimer.current = setTimeout(() => {
        setVisible(false);
      }, 2000);
    }
    return () => {
      if (autoCloseTimer.current) clearTimeout(autoCloseTimer.current);
    };
  }, [voiceState, response]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center transition-all duration-300 ${
        animating ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backdropFilter: 'blur(12px)', backgroundColor: 'rgba(0,0,0,0.75)' }}
    >
      {/* Cancel button */}
      <button
        onClick={onCancel}
        className="absolute top-6 right-6 p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors"
        aria-label="Cancel voice"
      >
        <X size={24} />
      </button>

      {/* Animated orb */}
      <div
        className={`voice-orb-large transition-all duration-500 ${
          animating ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
        } ${
          voiceState === 'listening'
            ? 'voice-orb-listening'
            : voiceState === 'processing'
              ? 'voice-orb-processing'
              : voiceState === 'speaking'
                ? 'voice-orb-speaking'
                : ''
        }`}
      >
        <div className="voice-orb-inner" />
        {voiceState === 'listening' && (
          <>
            <div className="voice-ring voice-ring-1" />
            <div className="voice-ring voice-ring-2" />
            <div className="voice-ring voice-ring-3" />
          </>
        )}
        {voiceState === 'processing' && <div className="voice-spinner" />}
      </div>

      {/* State label */}
      <p className="mt-6 text-sm text-[var(--text-muted)] uppercase tracking-widest">
        {voiceState === 'listening' && 'Listening...'}
        {voiceState === 'processing' && 'Thinking...'}
        {voiceState === 'speaking' && 'Speaking...'}
      </p>

      {/* Transcript */}
      <TranscriptDisplay transcript={transcript} isFinal={voiceState !== 'listening'} />

      {/* AI response */}
      <VoiceFeedback response={response} isComplete={voiceState === 'idle'} />
    </div>
  );
}
