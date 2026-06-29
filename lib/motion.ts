import type { Variants, Transition } from 'framer-motion';

// ── Reusable enter variants ───────────────────────────────────────────────────
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

export const fadeUpSm: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.88 },
  visible: { opacity: 1, scale: 1 },
};

export const scaleInSpring: Variants = {
  hidden: { opacity: 0, scale: 0.82 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', stiffness: 340, damping: 22 } as Transition,
  },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -24 },
  visible: { opacity: 1, x: 0 },
};

// ── Stagger containers ────────────────────────────────────────────────────────
export const stagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

export const staggerFast: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.05 },
  },
};

export const staggerSlow: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.2 },
  },
};

// ── Page-level transition ─────────────────────────────────────────────────────
export const pageVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: [0.22, 0.61, 0.36, 1] } as Transition,
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.99,
    transition: { duration: 0.18, ease: 'easeIn' } as Transition,
  },
};

// ── Common spring transitions ─────────────────────────────────────────────────
export const springSnappy: Transition = { type: 'spring', stiffness: 380, damping: 30 };
export const springGentle: Transition = { type: 'spring', stiffness: 240, damping: 26 };
export const springBouncy: Transition = { type: 'spring', stiffness: 320, damping: 20 };

// ── Micro-interaction defaults (apply to motion.button) ─────────────────────
export const btnHover = { scale: 1.025 };
export const btnTap   = { scale: 0.97  };
