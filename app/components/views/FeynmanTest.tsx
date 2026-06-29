'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { btnHover, btnTap } from '@/lib/motion';
import { callAI } from '@/lib/ai';
import { useLearningStore, type Concept } from '@/store/useLearningStore';
import SpeakerButton from '../SpeakerButton';

// ── Types ─────────────────────────────────────────────────────────────────────
interface AIFeynmanResponse {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  tipToImprove: string;
}

type InternalPhase = 'input' | 'grading' | 'results';

// ── Constants ─────────────────────────────────────────────────────────────────
const GRADING_MESSAGES = [
  'Reading your explanation…',
  'Checking your grasp of key concepts…',
  'Identifying what you got right…',
  'Finding the gaps to close…',
  'Preparing your assessment…',
];

// Predetermined confetti positions (avoids random on each render)
const CONFETTI_PIECES = [
  { left: '8%',  color: '#0D9488', delay: 0.0,  size: 8 },
  { left: '15%', color: '#22c55e', delay: 0.12, size: 6 },
  { left: '24%', color: '#f59e0b', delay: 0.05, size: 7 },
  { left: '33%', color: '#14B8A6', delay: 0.18, size: 9 },
  { left: '42%', color: '#22c55e', delay: 0.08, size: 6 },
  { left: '51%', color: '#0D9488', delay: 0.22, size: 8 },
  { left: '60%', color: '#f59e0b', delay: 0.03, size: 7 },
  { left: '69%', color: '#22c55e', delay: 0.15, size: 9 },
  { left: '78%', color: '#14B8A6', delay: 0.10, size: 6 },
  { left: '87%', color: '#0D9488', delay: 0.25, size: 8 },
  { left: '19%', color: '#f59e0b', delay: 0.20, size: 5 },
  { left: '55%', color: '#22c55e', delay: 0.07, size: 6 },
];

// ── Score styling ─────────────────────────────────────────────────────────────
function getScoreStyle(score: number) {
  if (score >= 7)
    return {
      hex: '#22c55e',
      textClass: 'text-success',
      bgClass: 'bg-success/10',
      borderClass: 'border-success/30',
      label: score === 10 ? 'Mastered' : score >= 9 ? 'Excellent' : 'Strong',
      showConfetti: true,
    };
  if (score >= 4)
    return {
      hex: '#f59e0b',
      textClass: 'text-amber-500',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      label: score >= 6 ? 'Developing' : 'Growing',
      showConfetti: false,
    };
  return {
    hex: '#ef4444',
    textClass: 'text-alert',
    bgClass: 'bg-alert/10',
    borderClass: 'border-alert/30',
    label: 'Keep Studying',
    showConfetti: false,
  };
}

// ── Target concept picker (exported for PracticeView) ─────────────────────────
export function pickFeynmanConcept(concepts: Concept[], struggled: string[]): Concept {
  if (!concepts.length) return { id: '', title: 'Unknown', shortDescription: '' };

  if (!struggled.length) {
    // No struggles → pick a middle-complexity concept
    return concepts[Math.floor(concepts.length / 2)] ?? concepts[0];
  }

  const counts = new Map<string, number>();
  for (const id of struggled) counts.set(id, (counts.get(id) ?? 0) + 1);

  let maxId = struggled[0];
  let maxCount = 0;
  for (const [id, count] of counts) {
    if (count > maxCount) { maxCount = count; maxId = id; }
  }

  return concepts.find((c) => c.id === maxId) ?? concepts[0];
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function ConfettiBurst() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl" aria-hidden>
      {CONFETTI_PIECES.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            left: p.left,
            top: '-12px',
            width: p.size,
            height: p.size,
            background: p.color,
            animation: `confettiFall 1.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}s both`,
          }}
        />
      ))}
    </div>
  );
}

function ScoreRing({
  score,
  animated,
  hex,
}: {
  score: number;
  animated: boolean;
  hex: string;
}) {
  const r = 72;
  const circ = 2 * Math.PI * r;
  const offset = animated ? circ - (score / 10) * circ : circ;

  return (
    <svg width="172" height="172" className="-rotate-90" aria-hidden>
      {/* Track */}
      <circle cx="86" cy="86" r={r} fill="none" stroke="#e7e5e4" strokeWidth="10" />
      {/* Fill */}
      <circle
        cx="86"
        cy="86"
        r={r}
        fill="none"
        stroke={hex}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        style={{
          transition: 'stroke-dashoffset 1.6s cubic-bezier(0.22, 0.61, 0.36, 1)',
          filter: `drop-shadow(0 0 8px ${hex}55)`,
        }}
      />
    </svg>
  );
}

function GradingScreen({ msgIdx }: { msgIdx: number }) {
  return (
    <div className="view-enter flex flex-col items-center gap-8 py-12">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-[3px] border-stone-100" />
        <div className="absolute inset-0 rounded-full border-[3px] border-primary border-t-transparent animate-spin" />
        <div
          className="absolute inset-[6px] rounded-full border-[2.5px] border-primary-light border-b-transparent animate-spin"
          style={{ animationDuration: '0.7s', animationDirection: 'reverse' }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-2xl">
          🧠
        </div>
      </div>

      <div className="text-center">
        <h2
          className="text-2xl font-semibold text-stone-900 mb-2"
          style={{ fontFamily: 'var(--font-fraunces), serif' }}
        >
          Grading your explanation
        </h2>
        <p
          key={msgIdx}
          className="text-sm text-stone-400 feynman-msg-fade"
          style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
        >
          {GRADING_MESSAGES[msgIdx]}
        </p>
      </div>

      {/* Animated dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-primary animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function FeynmanTest({
  concept,
  onComplete,
}: {
  concept: Concept;
  onComplete: () => void;
}) {
  const { setFeynmanResult } = useLearningStore();

  const [phase, setPhase] = useState<InternalPhase>('input');
  const [userText, setUserText] = useState('');
  const [cardFocused, setCardFocused] = useState(false);
  const [result, setResult] = useState<AIFeynmanResponse | null>(null);
  const [msgIdx, setMsgIdx] = useState(0);
  const [animated, setAnimated] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);
  const [relearning, setRelearning] = useState(false);
  const [relearningText, setRelearningText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Cycle grading messages
  useEffect(() => {
    if (phase !== 'grading') return;
    const t = setInterval(() => setMsgIdx((i) => (i + 1) % GRADING_MESSAGES.length), 1100);
    return () => clearInterval(t);
  }, [phase]);

  // Trigger ring + count-up animations after results mount
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setAnimated(true), 200);
    return () => clearTimeout(t);
  }, [result]);

  // Count-up from 0 → score
  useEffect(() => {
    if (!animated || !result) return;
    let current = 0;
    const target = result.score;
    const steps = 40;
    const increment = target / steps;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setDisplayScore(target);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.round(current));
      }
    }, 1600 / steps);
    return () => clearInterval(timer);
  }, [animated, result]);

  // ── Submit handler ──────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (!userText.trim()) return;
    setSubmitting(true);
    setPhase('grading');
    setMsgIdx(0);

    try {
      const raw = (await callAI(
        `You are an expert learning assessor using the Feynman Technique. A student attempted to explain a concept in their own words. Grade their understanding and identify gaps. Be encouraging but honest. Return JSON: { "score": <number 1-10>, "verdict": "<one sentence summary like 'Good grasp of basics but missing key mechanism'>", "strengths": ["specific thing they got right"], "gaps": ["specific thing they missed or got wrong"], "tipToImprove": "one actionable sentence on what to study next" }`,
        `CONCEPT: ${concept.title}\nCORRECT DESCRIPTION: ${concept.shortDescription}\nSTUDENT'S EXPLANATION: ${userText.trim()}`,
        true
      )) as unknown as AIFeynmanResponse;

      const validated: AIFeynmanResponse = {
        score: Math.max(1, Math.min(10, Number(raw.score) || 5)),
        verdict: raw.verdict || 'Assessment complete.',
        strengths: Array.isArray(raw.strengths) ? raw.strengths : [],
        gaps: Array.isArray(raw.gaps) ? raw.gaps : [],
        tipToImprove: raw.tipToImprove || 'Review the core concepts and try explaining again.',
      };

      setResult(validated);
      setFeynmanResult({ ...validated, conceptTitle: concept.title });
      setPhase('results');
    } catch (err) {
      console.error('Feynman grading error:', err);
      const fallback: AIFeynmanResponse = {
        score: 5,
        verdict: 'Could not fully grade — but you gave it a real shot.',
        strengths: ['You attempted to explain the concept in your own words'],
        gaps: ['Try to be more specific about how it works mechanically'],
        tipToImprove: 'Review the concept description and focus on the core mechanism.',
      };
      setResult(fallback);
      setFeynmanResult({ ...fallback, conceptTitle: concept.title });
      setPhase('results');
    }
  }, [userText, concept, setFeynmanResult]);

  // ── Re-learn gaps ──────────────────────────────────────────────────────────
  const handleRelearn = useCallback(async () => {
    if (!result?.gaps.length) return;
    setRelearning(true);
    setRelearningText('');

    try {
      const text = await callAI(
        'You are a skilled educator who re-explains concepts using vivid analogies and clear examples.',
        `A student studying "${concept.title}" has these specific knowledge gaps: ${result.gaps.join('; ')}. Re-explain these missing pieces clearly, using fresh analogies. Keep it under 150 words.`
      );
      setRelearningText(text as string);
    } catch {
      setRelearningText(`Let's revisit the key points of "${concept.title}". Focus on how the core mechanism works step by step — try to connect it to something you already understand well.`);
    } finally {
      setRelearning(false);
    }
  }, [result, concept]);

  // ── Grading screen ────────────────────────────────────────────────────────
  if (phase === 'grading') {
    return <GradingScreen msgIdx={msgIdx} />;
  }

  // ── Results screen ────────────────────────────────────────────────────────
  if (phase === 'results' && result) {
    const style = getScoreStyle(result.score);

    return (
      <div className="view-enter flex flex-col items-center gap-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 bg-stone-900 text-white text-xs font-semibold px-3 py-1.5 rounded-full mb-4 tracking-wide uppercase">
            <span>🧠</span>
            Feynman Assessment
          </div>
          <h1
            className="text-3xl font-semibold text-stone-900"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Here's how you did
          </h1>
        </div>

        {/* ── Score ring card ── */}
        <div
          className={`relative w-full max-w-2xl border ${style.borderClass} rounded-2xl p-8 flex flex-col sm:flex-row items-center gap-8 overflow-hidden`}
          style={{
            background: result.score >= 7
              ? 'linear-gradient(145deg, #f0fdf4 0%, #ffffff 60%)'
              : result.score >= 4
              ? 'linear-gradient(145deg, #fffbeb 0%, #ffffff 60%)'
              : 'linear-gradient(145deg, #fef2f2 0%, #ffffff 60%)',
          }}
        >
          {/* Confetti for high scores */}
          {style.showConfetti && animated && <ConfettiBurst />}

          {/* Ring + count-up */}
          <div className="relative flex-shrink-0">
            <ScoreRing score={result.score} animated={animated} hex={style.hex} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-5xl font-semibold tabular-nums leading-none ${style.textClass}`}
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                {displayScore}
              </span>
              <span className="text-xs text-stone-400 mt-1 font-medium">out of 10</span>
            </div>
          </div>

          {/* Verdict */}
          <div className="flex-1 text-center sm:text-left">
            <p className={`text-xs font-semibold uppercase tracking-widest mb-2 ${style.textClass}`}>
              {style.label}
            </p>
            <p
              className="text-lg font-semibold text-stone-900 leading-snug mb-3"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              "{result.verdict}"
            </p>
            <p className="text-xs text-stone-500">
              Concept tested:{' '}
              <span className="font-semibold text-stone-700">{concept.title}</span>
            </p>
          </div>
        </div>

        {/* ── Strengths + Gaps ── */}
        <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Strengths */}
          <motion.div
            initial={{ rotateX: 90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 240, damping: 24 }}
            style={{ transformPerspective: 900 }}
            className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-base">✅</span>
              <h3
                className="text-sm font-semibold text-stone-900"
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                What you got right
              </h3>
            </div>
            {result.strengths.length > 0 ? (
              <ul className="space-y-2">
                {result.strengths.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-[13px] text-stone-600 leading-snug"
                  >
                    <span className="w-4 h-4 rounded-full bg-success/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-2.5 h-2.5 text-success" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-stone-400 italic">Keep going — every attempt builds understanding.</p>
            )}
          </motion.div>

          {/* Gaps */}
          <motion.div
            initial={{ rotateX: 90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ delay: 0.28, type: 'spring', stiffness: 240, damping: 24 }}
            style={{ transformPerspective: 900 }}
            className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-base">🔍</span>
              <h3
                className="text-sm font-semibold text-stone-900"
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                Gaps to close
              </h3>
            </div>
            {result.gaps.length > 0 ? (
              <ul className="space-y-2">
                {result.gaps.map((g, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-[13px] text-stone-600 leading-snug"
                  >
                    <span className="w-4 h-4 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-2.5 h-2.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.34 16a2 2 0 001.73 3z" />
                      </svg>
                    </span>
                    {g}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-success font-medium">No gaps found — excellent work!</p>
            )}
          </motion.div>
        </div>

        {/* ── Tip card ── */}
        {result.tipToImprove && (
          <div className="reveal-d2 w-full max-w-2xl bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-start gap-4">
            <span className="text-xl flex-shrink-0 mt-0.5">💡</span>
            <div>
              <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-1">
                Your next step
              </p>
              <p
                className="text-[13.5px] text-stone-700 leading-[1.7]"
                style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
              >
                {result.tipToImprove}
              </p>
            </div>
          </div>
        )}

        {/* ── Re-learn section ── */}
        {result.gaps.length > 0 && (
          <div className="reveal-d3 w-full max-w-2xl">
            {!relearningText && !relearning && (
              <motion.button
                onClick={handleRelearn}
                whileHover={btnHover}
                whileTap={btnTap}
                className="w-full flex items-center justify-center gap-2.5 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold py-3.5 rounded-xl transition-all duration-200 text-sm group"
              >
                <span>🔄</span>
                Re-learn my gaps
                <svg
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </motion.button>
            )}

            {relearning && (
              <div className="slide-down rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-2">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">💡</span>
                  <span className="text-sm font-semibold text-amber-800"
                        style={{ fontFamily: 'var(--font-fraunces), serif' }}>
                    Re-explaining the gaps…
                  </span>
                </div>
                <div className="shimmer h-3.5 w-full rounded-md" />
                <div className="shimmer h-3.5 w-[87%] rounded-md" />
                <div className="shimmer h-3.5 w-full rounded-md" />
                <div className="shimmer h-3.5 w-[72%] rounded-md" />
              </div>
            )}

            {relearningText && (
              <div className="slide-down rounded-2xl border border-amber-200 bg-amber-50 overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-amber-100">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">💡</span>
                    <span
                      className="text-[13px] font-semibold text-amber-800"
                      style={{ fontFamily: 'var(--font-fraunces), serif' }}
                    >
                      Here's another way to think about it
                    </span>
                  </div>
                  <SpeakerButton text={relearningText} />
                </div>
                <div className="px-5 py-4">
                  <p
                    className="text-[13.5px] text-amber-900 leading-[1.8]"
                    style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                  >
                    {relearningText}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Action buttons ── */}
        <div className="reveal-d4 w-full max-w-2xl flex flex-col sm:flex-row gap-3">
          <motion.button
            onClick={() => {
              setPhase('input');
              setUserText('');
              setResult(null);
              setAnimated(false);
              setDisplayScore(0);
              setRelearningText('');
              setSubmitting(false);
            }}
            whileHover={btnHover}
            whileTap={btnTap}
            className="flex-1 flex items-center justify-center gap-2 border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 font-semibold py-3.5 rounded-xl transition-all duration-200 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Try again
          </motion.button>

          <motion.button
            onClick={onComplete}
            whileHover={btnHover}
            whileTap={btnTap}
            className="flex-1 flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md text-sm group"
          >
            See my mastery dashboard
            <svg
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
              fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
        </div>
      </div>
    );
  }

  // ── Input phase ────────────────────────────────────────────────────────────
  const wordCount = userText.trim() ? userText.trim().split(/\s+/).length : 0;
  const hasEnough = wordCount >= 20;

  return (
    <div className="view-enter flex flex-col items-center gap-6">

      {/* ── Hero header ── */}
      <div className="text-center max-w-xl">
        <div className="inline-flex items-center gap-2 bg-stone-900 text-white text-xs font-semibold px-3.5 py-2 rounded-full mb-5 tracking-wide uppercase">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          The Feynman Test · Signature Feature
        </div>
        <h1
          className="text-4xl sm:text-5xl font-semibold text-stone-900 leading-[1.12] mb-4"
          style={{ fontFamily: 'var(--font-fraunces), serif' }}
        >
          Teach it to<br />
          <span className="text-primary">prove</span> you know it.
        </h1>
        <p className="text-stone-400 text-sm leading-relaxed max-w-sm mx-auto">
          If you can't explain it simply, you don't understand it yet.
          Pretend you're teaching a friend — no jargon, just clarity.
        </p>
      </div>

      {/* ── Concept highlight card (visually striking) ── */}
      <div className="w-full max-w-2xl relative overflow-hidden rounded-2xl feynman-hero">
        {/* Decorative orb */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #5eead4 0%, transparent 70%)' }}
        />
        <div className="relative p-6 flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0 border border-white/20">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-teal-200 uppercase tracking-widest mb-1">
              Your concept to explain
            </p>
            <p
              className="text-xl font-semibold text-white leading-snug"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              {concept.title}
            </p>
            <p className="text-[13px] text-teal-100/80 mt-1.5 leading-relaxed">
              {concept.shortDescription}
            </p>
          </div>
        </div>
      </div>

      {/* ── Writing card ── */}
      <div
        className={[
          'w-full max-w-2xl bg-white rounded-2xl border shadow-sm transition-all duration-300',
          cardFocused
            ? 'border-primary/40 shadow-[0_0_0_4px_rgba(13,148,136,0.08),0_4px_20px_rgba(13,148,136,0.06)]'
            : 'border-stone-200',
        ].join(' ')}
      >
        {/* Card header */}
        <div className="px-6 pt-5 pb-2 flex items-center justify-between border-b border-stone-100">
          <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
            Your explanation
          </p>
          {userText.length > 0 && (
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${hasEnough ? 'bg-success' : 'bg-stone-300'}`} />
              <span className={`text-[11px] font-semibold tabular-nums transition-colors duration-300 ${hasEnough ? 'text-success' : 'text-stone-300'}`}>
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
          )}
        </div>
        <div className="px-6 pt-4 pb-3">
          <textarea
            value={userText}
            onChange={(e) => setUserText(e.target.value)}
            onFocus={() => setCardFocused(true)}
            onBlur={() => setCardFocused(false)}
            rows={9}
            placeholder="Explain this concept in your own words… Imagine you're teaching it to a friend who has never heard of it before."
            className="w-full resize-none text-stone-800 placeholder-stone-300 text-[15px] leading-7 focus:outline-none bg-transparent"
            style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
          />
        </div>
        <div className="mx-6 h-px bg-stone-100" />
        <div className="px-6 py-3 flex items-center gap-3">
          <span className="text-[11px] text-stone-300 flex-1">
            {hasEnough
              ? 'Great — you have enough to be graded. Quality over length.'
              : `Aim for at least 20 words (${Math.max(0, 20 - wordCount)} more)`}
          </span>
        </div>
      </div>

      {/* ── Submit ── */}
      <div className="w-full max-w-2xl">
        <motion.button
          onClick={handleSubmit}
          disabled={!userText.trim()}
          whileHover={userText.trim() ? btnHover : {}}
          whileTap={userText.trim() ? btnTap : {}}
          className="w-full group flex items-center justify-center gap-2.5 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-100 disabled:text-stone-300 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md text-[15px]"
        >
          <motion.span
            className="inline-block text-base"
            animate={submitting ? { rotate: 360 } : { rotate: 0 }}
            transition={submitting ? { duration: 0.6, repeat: Infinity, ease: 'linear' } : {}}
          >
            🧠
          </motion.span>
          Submit for AI grading
          <svg
            className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
            fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </motion.button>
        <p className="text-center text-[11px] text-stone-300 mt-3">
          Graded 1–10 on accuracy, clarity, and completeness
        </p>
      </div>
    </div>
  );
}
