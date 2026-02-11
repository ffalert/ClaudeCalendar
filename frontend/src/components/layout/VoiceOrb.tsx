'use client';

import { useCallback } from 'react';
import clsx from 'clsx';
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react';
import { useVoice } from '@/hooks/use-voice';
import { VoiceOverlay } from '@/components/voice/VoiceOverlay';
import { WakeWordListener } from '@/components/voice/WakeWordListener';

export function VoiceOrb() {
  const { voiceState, startListening, stopListening, cancel, isSupported } = useVoice();

  const handleClick = useCallback(() => {
    if (voiceState === 'idle') {
      startListening();
    } else if (voiceState === 'listening') {
      stopListening();
    }
    // processing/speaking: do nothing on click
  }, [voiceState, startListening, stopListening]);

  const handleWakeWord = useCallback(() => {
    if (voiceState === 'idle') {
      startListening();
    }
  }, [voiceState, startListening]);

  if (!isSupported) return null;

  const icon = (() => {
    switch (voiceState) {
      case 'listening':
        return <MicOff size={22} />;
      case 'processing':
        return <Loader2 size={22} className="animate-spin" />;
      case 'speaking':
        return <Volume2 size={22} />;
      case 'error':
        return <Mic size={22} />;
      default:
        return <Mic size={22} />;
    }
  })();

  return (
    <>
      <WakeWordListener enabled={voiceState === 'idle'} onWakeWord={handleWakeWord} />

      <button
        onClick={handleClick}
        className={clsx(
          'fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full flex items-center justify-center',
          'shadow-lg transition-all duration-300',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]',
          'md:bottom-6 md:right-6 bottom-20 right-4',
          voiceState === 'idle' &&
            'bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] voice-orb-idle',
          voiceState === 'listening' &&
            'bg-[var(--error)] text-white scale-110 voice-orb-btn-listening',
          voiceState === 'processing' &&
            'bg-[var(--primary)] text-white voice-orb-btn-processing',
          voiceState === 'speaking' &&
            'bg-[var(--success)] text-white voice-orb-btn-speaking',
          voiceState === 'error' && 'bg-[var(--error)]/50 text-white'
        )}
        aria-label={
          voiceState === 'idle'
            ? 'Start voice'
            : voiceState === 'listening'
              ? 'Stop listening'
              : 'Voice active'
        }
      >
        {icon}
        {/* Wake word active indicator */}
        {voiceState === 'idle' && (
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--primary)] opacity-60 animate-pulse" />
        )}
      </button>

      <VoiceOverlay onCancel={cancel} />
    </>
  );
}
