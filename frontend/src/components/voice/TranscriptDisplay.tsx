'use client';

interface TranscriptDisplayProps {
  transcript: string;
  isFinal: boolean;
}

export function TranscriptDisplay({ transcript, isFinal }: TranscriptDisplayProps) {
  if (!transcript) return null;

  return (
    <div className="w-full max-w-md mx-auto px-4 mt-6 max-h-32 overflow-y-auto">
      <p
        className={
          isFinal
            ? 'text-lg text-[var(--text-primary)] text-center transition-colors duration-300'
            : 'text-lg text-[var(--text-muted)] text-center transition-colors duration-300'
        }
      >
        {transcript}
        {!isFinal && (
          <span className="inline-block w-0.5 h-5 bg-[var(--text-muted)] ml-0.5 align-middle animate-cursor-blink" />
        )}
      </p>
    </div>
  );
}
