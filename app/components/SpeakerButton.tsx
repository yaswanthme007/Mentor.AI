'use client';

import { useState, useEffect } from 'react';

export default function SpeakerButton({
  text,
  size = 'sm',
}: {
  text: string;
  size?: 'sm' | 'md';
}) {
  const [speaking, setSpeaking] = useState(false);

  // Stop speech if text changes or component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    };
  }, [text]);

  const toggle = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utt = new SpeechSynthesisUtterance(text);
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
    setSpeaking(true);
  };

  const dim = size === 'md' ? 'p-2.5' : 'p-2';
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <button
      onClick={toggle}
      title={speaking ? 'Stop reading' : 'Read aloud'}
      className={[
        dim,
        'rounded-lg transition-all duration-200 flex-shrink-0',
        speaking
          ? 'bg-primary text-white shadow-sm'
          : 'bg-white/60 text-stone-400 hover:bg-white hover:text-primary border border-stone-200',
      ].join(' ')}
    >
      {speaking ? (
        <svg className={iconSize} fill="currentColor" viewBox="0 0 24 24">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
      ) : (
        <svg className={iconSize} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M15.536 8.464a5 5 0 010 7.072M12 18.364V5.636M6.343 8.464a7 7 0 000 7.072" />
        </svg>
      )}
    </button>
  );
}
