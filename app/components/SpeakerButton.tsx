'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { btnHover, btnTap } from '@/lib/motion';

export default function SpeakerButton({
  text,
  size = 'sm',
}: {
  text: string;
  size?: 'sm' | 'md';
}) {
  const [speaking, setSpeaking] = useState(false);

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
    utt.onend   = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
    setSpeaking(true);
  };

  const pad      = size === 'md' ? 'p-2.5' : 'p-2';
  const iconSize = size === 'md' ? 'w-4 h-4'  : 'w-3.5 h-3.5';

  return (
    <motion.button
      onClick={toggle}
      title={speaking ? 'Stop reading' : 'Read aloud'}
      whileHover={btnHover}
      whileTap={btnTap}
      className={[
        pad,
        'rounded-lg transition-colors duration-200 flex-shrink-0',
        speaking
          ? 'bg-primary text-white shadow-sm speaker-playing'
          : 'bg-white/60 text-stone-400 hover:bg-white hover:text-primary border border-stone-200',
      ].join(' ')}
    >
      {speaking ? (
        /* Animated pause bars */
        <svg className={iconSize} viewBox="0 0 24 24" fill="currentColor">
          <motion.rect
            x="6" y="4" width="4" height="16" rx="1"
            animate={{ scaleY: [1, 0.5, 1] }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: 'center' }}
          />
          <motion.rect
            x="14" y="4" width="4" height="16" rx="1"
            animate={{ scaleY: [1, 0.5, 1] }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
            style={{ transformOrigin: 'center' }}
          />
        </svg>
      ) : (
        <svg className={iconSize} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M15.536 8.464a5 5 0 010 7.072M12 18.364V5.636M6.343 8.464a7 7 0 000 7.072" />
        </svg>
      )}
    </motion.button>
  );
}
