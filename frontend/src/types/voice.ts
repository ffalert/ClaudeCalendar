export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export interface VoiceCommand {
  transcript: string;
  confidence: number;
  timestamp: string;
}

export interface TranscriptSegment {
  text: string;
  isFinal: boolean;
  timestamp: string;
}
