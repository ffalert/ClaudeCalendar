'use client';

import { useEffect, useState } from 'react';

interface VoiceFeedbackProps {
  response: string;
  isComplete: boolean;
}

export function VoiceFeedback({ response, isComplete }: VoiceFeedbackProps) {
  const [displayedWords, setDisplayedWords] = useState(0);

  const words = response ? response.split(' ') : [];

  useEffect(() => {
    if (!response) {
      setDisplayedWords(0);
      return;
    }

    if (isComplete) {
      setDisplayedWords(words.length);
      return;
    }

    // Typewriter effect: reveal one word at a time
    if (displayedWords < words.length) {
      const timer = setTimeout(() => {
        setDisplayedWords((prev) => prev + 1);
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [response, isComplete, displayedWords, words.length]);

  // Reset when response changes fundamentally
  useEffect(() => {
    setDisplayedWords(0);
  }, [response]);

  if (!response) return null;

  const visibleText = words.slice(0, displayedWords).join(' ');

  return (
    <div className="w-full max-w-md mx-auto px-4 mt-4">
      <p className="text-base text-[var(--primary)] text-center pl-4 border-l-2 border-[var(--primary)]/30 animate-voice-fade-in">
        {visibleText}
        {displayedWords < words.length && (
          <span className="inline-block w-0.5 h-4 bg-[var(--primary)] ml-0.5 align-middle animate-cursor-blink" />
        )}
      </p>
    </div>
  );
}
