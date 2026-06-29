'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUpSm, btnHover, btnTap } from '@/lib/motion';
import { callAI } from '@/lib/ai';
import { useLearningStore, type Concept } from '@/store/useLearningStore';
import SpeakerButton from '../SpeakerButton';
import FeynmanTest, { pickFeynmanConcept } from './FeynmanTest';

// ── Types ─────────────────────────────────────────────────────────────────────
interface QuizQuestion {
  id: string;
  conceptId: string;
  conceptTitle: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface AIQuizResponse {
  questions: QuizQuestion[];
}

type AnswerState = 'idle' | 'correct' | 'wrong';
type ViewPhase = 'loading' | 'quiz' | 'summary' | 'feynman';

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

// ── Score metadata ─────────────────────────────────────────────────────────────
function scoreConfig(score: number, total: number) {
  const pct = score / total;
  if (pct === 1)   return { label: 'Perfect!',           color: 'text-success',  ring: 'stroke-success',  bg: 'bg-success/10'  };
  if (pct >= 0.8)  return { label: 'Great work',         color: 'text-success',  ring: 'stroke-success',  bg: 'bg-success/10'  };
  if (pct >= 0.6)  return { label: 'Good effort',        color: 'text-primary',  ring: 'stroke-primary',  bg: 'bg-primary/10'  };
  if (pct >= 0.4)  return { label: 'Room to grow',       color: 'text-amber-600',ring: 'stroke-amber-500',bg: 'bg-amber-50'    };
  return               { label: 'Keep going',            color: 'text-stone-500',ring: 'stroke-stone-400',bg: 'bg-stone-100'   };
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round(((current + 1) / total) * 100);
  return (
    <div className="w-full h-1 bg-stone-100 rounded-full overflow-hidden">
      <div
        className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function ReteachCard({ text, loading }: { text: string; loading: boolean }) {
  return (
    <div
      className="slide-down mt-4 rounded-2xl border border-amber-200 bg-amber-50 overflow-hidden"
    >
      {/* Card header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-amber-100">
        <div className="flex items-center gap-2.5">
          <span className="text-xl leading-none">💡</span>
          <span
            className="text-[13px] font-semibold text-amber-800"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Let me explain this differently…
          </span>
        </div>
        {!loading && text && <SpeakerButton text={text} />}
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        {loading ? (
          <div className="space-y-2">
            <div className="shimmer h-3.5 w-full rounded-md" />
            <div className="shimmer h-3.5 w-[88%] rounded-md" />
            <div className="shimmer h-3.5 w-full rounded-md" />
            <div className="shimmer h-3.5 w-[75%] rounded-md" />
          </div>
        ) : (
          <p
            className="text-[13.5px] text-amber-900 leading-[1.8]"
            style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
          >
            {text}
          </p>
        )}
      </div>
    </div>
  );
}

function ScoreRing({
  score,
  total,
  color,
}: {
  score: number;
  total: number;
  color: string;
}) {
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / total) * circ;

  return (
    <svg width="120" height="120" className="-rotate-90">
      <circle cx="60" cy="60" r={r} fill="none" stroke="#e7e5e4" strokeWidth="8" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        className={`${color} transition-all duration-1000 ease-out`}
        style={{ filter: 'drop-shadow(0 0 6px rgba(13,148,136,0.3))' }}
      />
    </svg>
  );
}

// ── Loading skeleton ──────────────────────────────────────────────────────────
function QuizLoadingSkeleton() {
  return (
    <div className="view-enter flex flex-col items-center gap-6">
      <div className="text-center">
        <div className="shimmer h-5 w-44 rounded-full mx-auto mb-3" />
        <div className="shimmer h-9 w-56 rounded-lg mx-auto mb-2" />
        <div className="shimmer h-4 w-48 rounded mx-auto" />
      </div>
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-sm p-7">
        <div className="shimmer h-1 w-full rounded-full mb-6" />
        <div className="shimmer h-4 w-32 rounded-full mb-5" />
        <div className="shimmer h-6 w-full rounded mb-2" />
        <div className="shimmer h-6 w-4/5 rounded mb-8" />
        {[...Array(4)].map((_, i) => (
          <div key={i} className="shimmer h-14 w-full rounded-xl mb-3" />
        ))}
      </div>
      <div className="flex items-center justify-center gap-2">
        <div className="relative w-8 h-8">
          <div className="absolute inset-0 rounded-full border-[2.5px] border-stone-100" />
          <div className="absolute inset-0 rounded-full border-[2.5px] border-primary border-t-transparent animate-spin" />
        </div>
        <p className="text-sm text-stone-400"
           style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}>
          Generating questions…
        </p>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function PracticeView({
  onNext,
  onBack,
}: {
  onNext: () => void;
  onBack: () => void;
}) {
  const { concepts, setQuizResults } = useLearningStore();

  const [phase, setPhase] = useState<ViewPhase>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  // Per-question state
  const [qIdx, setQIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<AnswerState>('idle');
  const [shake, setShake] = useState(false);
  const [wrongFlash, setWrongFlash] = useState(false);

  // Re-teaching
  const [reteachLoading, setReteachLoading] = useState(false);
  const [reteachText, setReteachText] = useState('');

  // Running totals
  const [score, setScore] = useState(0);
  const [struggled, setStruggled] = useState<string[]>([]);

  // Feynman phase
  const [feynmanConcept, setFeynmanConcept] = useState<Concept | null>(null);

  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Cleanup timer on unmount ────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      window.speechSynthesis?.cancel();
    };
  }, []);

  // ── Generate questions on mount / retry ────────────────────────────────────
  useEffect(() => {
    if (!concepts.length) return;

    (async () => {
      setPhase('loading');
      setLoadError('');
      setQuestions([]);
      setQIdx(0);
      setScore(0);
      setStruggled([]);
      setSelectedIdx(null);
      setAnswerState('idle');
      try {
        const raw = (await callAI(
          `You are a quiz master. Generate exactly 5 multiple-choice questions testing understanding of these concepts. Each question tests ONE specific concept. Return JSON: { "questions": [{ "id": "q1", "conceptId": "c1", "conceptTitle": "...", "question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "Why this answer is correct in 1-2 sentences" }] }`,
          JSON.stringify(concepts),
          true
        )) as unknown as AIQuizResponse;

        const qs = Array.isArray(raw.questions) ? raw.questions.slice(0, 5) : [];
        if (!qs.length) throw new Error('No questions returned');
        setQuestions(qs);
        setPhase('quiz');
      } catch (err) {
        console.error('Quiz generation error:', err);
        setLoadError('Failed to generate quiz questions. Please go back and try again.');
        setPhase('quiz'); // show error state
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryCount]);

  // ── Advance to next question or summary ────────────────────────────────────
  const advance = useCallback(() => {
    const nextIdx = qIdx + 1;
    if (nextIdx >= questions.length) {
      // Save results
      const uniqueStruggled = [...new Set(struggled)];
      setQuizResults({ score, total: questions.length, struggledConceptIds: uniqueStruggled });
      setPhase('summary');
    } else {
      setQIdx(nextIdx);
      setSelectedIdx(null);
      setAnswerState('idle');
      setReteachText('');
      setReteachLoading(false);
    }
  }, [qIdx, questions.length, score, struggled, setQuizResults]);

  // ── Handle option selection ────────────────────────────────────────────────
  const handleAnswer = useCallback(
    async (optIdx: number) => {
      if (answerState !== 'idle') return;

      const q = questions[qIdx];
      const correct = optIdx === q.correctIndex;

      setSelectedIdx(optIdx);
      setAnswerState(correct ? 'correct' : 'wrong');

      if (correct) {
        setScore((s) => s + 1);
        advanceTimer.current = setTimeout(advance, 2000);
      } else {
        setShake(true);
        setWrongFlash(true);
        setTimeout(() => setShake(false), 400);
        setTimeout(() => setWrongFlash(false), 350);
        setStruggled((prev) => [...prev, q.conceptId]);
        setReteachLoading(true);
        try {
          const text = await callAI(
            'You are a skilled educator who re-explains concepts using vivid analogies and stories.',
            `The student just got a question about "${q.conceptTitle}" wrong. Re-explain this concept in a COMPLETELY different way than before. Use a real-world analogy or story. Keep it under 120 words.`
          );
          setReteachText(text as string);
        } catch {
          setReteachText(`Let's approach "${q.conceptTitle}" from a different angle. Think about it as a building block — understanding the foundation makes everything else click into place.`);
        } finally {
          setReteachLoading(false);
        }
      }
    },
    [answerState, questions, qIdx, advance]
  );

  // ── Option button appearance ────────────────────────────────────────────────
  function optionClass(i: number, correctIdx: number, ansState: AnswerState, selIdx: number | null) {
    const base = 'w-full flex items-center gap-4 px-4 py-3.5 rounded-xl border text-left transition-all duration-200 text-sm font-medium cursor-pointer disabled:cursor-default';

    if (ansState === 'idle') {
      return `${base} bg-stone-50 border-stone-200 text-stone-700 hover:bg-white hover:border-stone-300 hover:shadow-sm active:scale-[0.99]`;
    }

    // answered state
    if (i === correctIdx) {
      return `${base} bg-success/10 border-success text-stone-900`;
    }
    if (i === selIdx && ansState === 'wrong') {
      return `${base} bg-alert/10 border-alert text-stone-900`;
    }
    return `${base} bg-stone-50 border-stone-100 text-stone-400 opacity-60`;
  }

  function letterClass(i: number, correctIdx: number, ansState: AnswerState, selIdx: number | null) {
    const base = 'w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all duration-200';
    if (ansState === 'idle') return `${base} bg-stone-200 text-stone-600`;
    if (i === correctIdx) return `${base} bg-success text-white`;
    if (i === selIdx && ansState === 'wrong') return `${base} bg-alert text-white`;
    return `${base} bg-stone-200 text-stone-400`;
  }

  // ── Loading / error ────────────────────────────────────────────────────────
  if (phase === 'loading') return <QuizLoadingSkeleton />;

  if (loadError) {
    return (
      <div className="view-enter flex flex-col items-center gap-5 text-center py-24">
        <div className="w-12 h-12 rounded-full bg-alert/10 flex items-center justify-center">
          <svg className="w-5 h-5 text-alert" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.34 16a2 2 0 001.73 3z" />
          </svg>
        </div>
        <div>
          <p className="text-stone-700 font-semibold text-sm mb-1">Could not generate quiz</p>
          <p className="text-stone-400 text-xs">Check your connection or try again.</p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            onClick={() => setRetryCount((n) => n + 1)}
            whileHover={btnHover}
            whileTap={btnTap}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 shadow-sm"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Try again
          </motion.button>
          <motion.button onClick={onBack} whileHover={btnHover} whileTap={btnTap} className="text-sm text-stone-400 hover:text-stone-600 transition-colors">
            ← Back to map
          </motion.button>
        </div>
      </div>
    );
  }

  // ── Summary screen ────────────────────────────────────────────────────────
  if (phase === 'summary') {
    const total = questions.length;
    const cfg = scoreConfig(score, total);
    const uniqueStruggled = [...new Set(struggled)];
    const struggledConcepts = concepts.filter((c) => uniqueStruggled.includes(c.id));

    return (
      <div className="view-enter flex flex-col items-center gap-7 py-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 bg-violet-100 text-violet-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-4 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
            Quiz Complete
          </div>
          <h1
            className="text-4xl font-semibold text-stone-900"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            {cfg.label}
          </h1>
        </div>

        {/* Score card */}
        <div className={`w-full max-w-2xl ${cfg.bg} rounded-2xl border border-stone-200 p-7 flex flex-col sm:flex-row items-center gap-7`}>
          {/* Ring */}
          <div className="relative flex-shrink-0">
            <ScoreRing score={score} total={total} color={cfg.ring} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-3xl font-semibold ${cfg.color} leading-none`}
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                {score}/{total}
              </span>
              <span className="text-[10px] text-stone-400 font-medium mt-0.5 uppercase tracking-wide">
                correct
              </span>
            </div>
          </div>

          {/* Detail */}
          <div className="flex-1 text-center sm:text-left">
            <p
              className="text-base font-semibold text-stone-800 mb-2"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              {score === total
                ? 'You answered every question correctly.'
                : score === 0
                ? "Don't worry — the Feynman test will help solidify these concepts."
                : `You got ${score} out of ${total} questions right.`}
            </p>
            <p className="text-sm text-stone-500 leading-relaxed">
              {score < total
                ? "The next phase will ask you to explain these concepts in your own words — that's where real understanding gets proven."
                : "Now let's prove it with the Feynman technique — explaining what you know in your own words."}
            </p>
          </div>
        </div>

        {/* Struggled concepts */}
        {struggledConcepts.length > 0 && (
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-sm p-5">
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-3">
              Concepts to revisit
            </p>
            <div className="flex flex-wrap gap-2">
              {struggledConcepts.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1.5 rounded-lg"
                >
                  <span className="w-1 h-1 rounded-full bg-amber-400 flex-shrink-0" />
                  {c.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="flex flex-col items-center gap-2">
          <motion.button
            onClick={() => {
              const target = pickFeynmanConcept(concepts, struggled);
              setFeynmanConcept(target);
              setPhase('feynman');
            }}
            whileHover={btnHover}
            whileTap={btnTap}
            className="inline-flex items-center gap-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md text-[15px] group"
          >
            <span>🧠</span>
            Take the Feynman Test
            <svg
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
              fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
          <p className="text-[11px] text-stone-300">
            Explain it in your own words — that's how you really learn it.
          </p>
        </div>
      </div>
    );
  }

  // ── Feynman Test ──────────────────────────────────────────────────────────
  if (phase === 'feynman' && feynmanConcept) {
    return (
      <FeynmanTest
        concept={feynmanConcept}
        onComplete={onNext}
      />
    );
  }

  // ── Quiz screen ────────────────────────────────────────────────────────────
  const q = questions[qIdx];
  if (!q) return null;

  const showFeedback = answerState !== 'idle';
  const isCorrect = answerState === 'correct';
  const isWrong = answerState === 'wrong';

  return (
    <div className="view-enter flex flex-col items-center gap-5">
      {/* Header */}
      <div className="w-full max-w-2xl flex items-center justify-between">
        <div className="inline-flex items-center gap-2 bg-violet-100 text-violet-700 text-xs font-semibold px-3 py-1.5 rounded-full tracking-wide uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
          Step 3 of 4 — Practice
        </div>
        <motion.button
          onClick={onBack}
          whileHover={btnHover}
          whileTap={btnTap}
          className="text-xs text-stone-400 hover:text-stone-600 flex items-center gap-1.5 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Map
        </motion.button>
      </div>

      {/* Question card */}
      <div className={[
        'w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden transition-all duration-200 relative',
        shake ? 'wrong-shake' : '',
      ].join(' ')}>
        <AnimatePresence>
          {wrongFlash && (
            <motion.div
              initial={{ opacity: 0.3 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute inset-0 z-10 bg-alert/20 pointer-events-none rounded-2xl"
            />
          )}
        </AnimatePresence>

        {/* Progress bar — flush to top */}
        <ProgressBar current={qIdx} total={questions.length} />

        <div className="px-6 pt-5 pb-6">
          {/* Q number + concept chip */}
          <div className="flex items-center justify-between mb-5">
            <span className="text-xs font-semibold text-stone-400 tabular-nums">
              Question {qIdx + 1} of {questions.length}
            </span>
            <span className="text-[11px] font-semibold bg-stone-100 text-stone-500 px-2.5 py-1 rounded-full">
              {q.conceptTitle}
            </span>
          </div>

          {/* Question text */}
          <h2
            className="text-[19px] font-semibold text-stone-900 leading-[1.4] mb-6"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            {q.question}
          </h2>

          {/* Options */}
          <motion.div
            key={qIdx}
            initial="hidden"
            animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.07 } } }}
            className="space-y-2.5"
          >
            {q.options.map((opt, i) => (
              <motion.button
                key={i}
                variants={fadeUpSm}
                onClick={() => handleAnswer(i)}
                disabled={answerState !== 'idle'}
                whileHover={answerState === 'idle' ? btnHover : {}}
                whileTap={answerState === 'idle' ? btnTap : {}}
                className={optionClass(i, q.correctIndex, answerState, selectedIdx)}
              >
                {/* Letter badge */}
                <span className={letterClass(i, q.correctIndex, answerState, selectedIdx)}>
                  {OPTION_LABELS[i]}
                </span>

                {/* Option text */}
                <span className="flex-1 leading-snug">{opt}</span>

                {/* Trailing icon for answered state */}
                {showFeedback && i === q.correctIndex && (
                  <svg className="w-4 h-4 text-success flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {showFeedback && i === selectedIdx && isWrong && (
                  <svg className="w-4 h-4 text-alert flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </motion.button>
            ))}
          </motion.div>

          {/* Feedback row */}
          {showFeedback && (
            <div className="slide-down mt-5 space-y-1">
              {/* Verdict line */}
              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${isCorrect ? 'text-success' : 'text-alert'}`}>
                {isCorrect ? (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    Correct!
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Not quite.
                  </>
                )}
              </div>

              {/* Explanation */}
              <p className="text-[13px] text-stone-500 leading-relaxed">
                {q.explanation}
              </p>

              {/* Correct-answer auto-advance hint */}
              {isCorrect && (
                <p className="text-[11px] text-stone-300 mt-2">
                  Moving to next question…
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Re-teaching card (wrong answers) */}
      <AnimatePresence>
        {isWrong && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className="w-full max-w-2xl overflow-hidden"
          >
            <div className="mt-2">
              <ReteachCard text={reteachText} loading={reteachLoading} />

              {/* "Got it" button — show once reteach content is ready */}
              {!reteachLoading && (
                <div className="slide-down mt-4 flex justify-end">
                  <motion.button
                    onClick={advance}
                    whileHover={btnHover}
                    whileTap={btnTap}
                    className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 text-sm group"
                  >
                    Got it, next question
                    <svg
                      className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                      fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Score tracker (bottom-right) */}
      <div className="w-full max-w-2xl flex items-center justify-between text-xs text-stone-300 px-1">
        <span>{qIdx} answered</span>
        <span>{score} correct so far</span>
      </div>
    </div>
  );
}
