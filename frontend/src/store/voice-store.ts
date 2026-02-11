'use client';

import { create } from 'zustand';
import type { VoiceState } from '@/types/voice';

interface VoiceStore {
  voiceState: VoiceState;
  transcript: string;
  response: string;
  error: string | null;
  setVoiceState: (state: VoiceState) => void;
  setTranscript: (transcript: string) => void;
  setResponse: (response: string) => void;
  setError: (error: string | null) => void;
  clearVoice: () => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  voiceState: 'idle',
  transcript: '',
  response: '',
  error: null,
  setVoiceState: (voiceState) => set({ voiceState }),
  setTranscript: (transcript) => set({ transcript }),
  setResponse: (response) => set({ response }),
  setError: (error) => set({ error }),
  clearVoice: () => set({ voiceState: 'idle', transcript: '', response: '', error: null }),
}));
