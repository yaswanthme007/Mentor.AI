'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { scaleIn, staggerFast, btnHover, btnTap } from '@/lib/motion';
import { callAI } from '@/lib/ai';
import {
  useLearningStore,
  type Concept,
  type QuizResults,
  type FeynmanResult,
} from '@/store/useLearningStore';
import SpeakerButton from '../SpeakerButton';

// ── Types ─────────────────────────────────────────────────────────────────────
interface ScheduleDay {
  day: number;
  date: string;
  concepts: string[];
  activity: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function getMasteryStyle(score: number) {
  if (score >= 80) return { hex: '#22c55e', label: 'Mastered',    textClass: 'text-success',   bgClass: 'bg-success/8',   ringTrack: '#dcfce7' };
  if (score >= 60) return { hex: '#0D9488', label: 'Strong',      textClass: 'text-primary',   bgClass: 'bg-primary/5',   ringTrack: '#ccfbf1' };
  if (score >= 40) return { hex: '#f59e0b', label: 'Developing',  textClass: 'text-amber-500', bgClass: 'bg-amber-50',    ringTrack: '#fef3c7' };
  return              { hex: '#ef4444', label: 'Keep Going',   textClass: 'text-alert',     bgClass: 'bg-alert/8',     ringTrack: '#fee2e2' };
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function MasteryRing({
  score,
  animated,
  hex,
  trackColor,
}: {
  score: number;
  animated: boolean;
  hex: string;
  trackColor: string;
}) {
  const r = 92;
  const circ = 2 * Math.PI * r;
  const offset = animated ? circ - (score / 100) * circ : circ;

  return (
    <svg width="224" height="224" className="-rotate-90" aria-hidden>
      <circle cx="112" cy="112" r={r} fill="none" stroke={trackColor} strokeWidth="14" />
      <circle
        cx="112"
        cy="112"
        r={r}
        fill="none"
        stroke={hex}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        style={{
          transition: 'stroke-dashoffset 2s cubic-bezier(0.22, 0.61, 0.36, 1)',
          filter: `drop-shadow(0 0 12px ${hex}60)`,
        }}
      />
    </svg>
  );
}

function TimelineDay({
  day,
  isLast,
  index,
}: {
  day: ScheduleDay;
  isLast: boolean;
  index: number;
}) {
  const isFirst = day.day === 1;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 280, damping: 28 }}
      className="flex gap-4"
    >
      {/* Marker column */}
      <div className="flex flex-col items-center flex-shrink-0">
        <div
          className={[
            'w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold z-10',
            isFirst
              ? 'bg-primary text-white shadow-sm shadow-primary/30'
              : 'bg-white border-2 border-stone-200 text-stone-500',
          ].join(' ')}
          style={{ fontFamily: 'var(--font-fraunces), serif' }}
        >
          {day.day}
        </div>
        {!isLast && <div className="w-px flex-1 bg-stone-200 mt-1.5 mb-0" />}
      </div>

      {/* Content */}
      <div className="pb-5 flex-1">
        <p
          className={`text-[11px] font-semibold uppercase tracking-wider mb-2 ${
            isFirst ? 'text-primary' : 'text-stone-400'
          }`}
        >
          {day.date}
        </p>
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
          {day.concepts && day.concepts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {day.concepts.map((c, i) => (
                <span
                  key={i}
                  className="text-[11px] font-medium bg-primary/8 text-primary-dark px-2 py-0.5 rounded-md border border-primary/15"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
          <p
            className="text-[13px] text-stone-600 leading-relaxed"
            style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
          >
            {day.activity}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function TimelineSkeleton() {
  return (
    <div className="space-y-0">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex gap-4">
          <div className="flex flex-col items-center flex-shrink-0">
            <div className="shimmer w-9 h-9 rounded-full" />
            {i < 3 && <div className="w-px flex-1 bg-stone-100 mt-1.5" style={{ minHeight: 56 }} />}
          </div>
          <div className="pb-5 flex-1">
            <div className="shimmer h-3 w-20 rounded mb-2" />
            <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-2">
              <div className="shimmer h-3.5 w-full rounded" />
              <div className="shimmer h-3.5 w-3/4 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Guard wrapper (avoids hooks-after-return) ─────────────────────────────────
export default function MasteryView({
  onBack,
  onReset,
}: {
  onBack: () => void;
  onReset: () => void;
}) {
  const { quizResults, feynmanResult } = useLearningStore();

  if (process.env.NODE_ENV !== 'production') {
    console.log('[MasteryView guard] quizResults:', quizResults);
    console.log('[MasteryView guard] feynmanResult:', feynmanResult);
  }

  if (!quizResults || !feynmanResult) {
    return (
      <div className="view-enter flex flex-col items-center gap-5 text-center py-24">
        <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center">
          <svg className="w-5 h-5 text-stone-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <div>
          <p className="text-stone-700 font-semibold text-sm mb-1">No results yet</p>
          <p className="text-stone-400 text-xs">Complete the quiz and Feynman test first.</p>
        </div>
        <button onClick={onReset} className="text-sm text-primary underline underline-offset-2">
          ← Start a new topic
        </button>
      </div>
    );
  }

  return (
    <MasteryDashboard
      quizResults={quizResults}
      feynmanResult={feynmanResult}
      onBack={onBack}
      onReset={onReset}
    />
  );
}

// ── Dashboard (all hooks inside, no early returns above them) ─────────────────
function MasteryDashboard({
  quizResults,
  feynmanResult,
  onBack,
  onReset,
}: {
  quizResults: QuizResults;
  feynmanResult: FeynmanResult;
  onBack: () => void;
  onReset: () => void;
}) {
  const { title, concepts } = useLearningStore();

  // ── Derived values ────────────────────────────────────────────────────────
  // Formula: quiz contributes 50% (out of 5 Qs), Feynman 50% (out of 10).
  const rawScore = (quizResults.score / 5) * 50 + (feynmanResult.score / 10) * 50;
  const masteryScore = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 0;

  // Safe display title — reject anything that looks like raw notes (>80 chars).
  // title is set by MapView from the AI; if empty or suspiciously long, fall back.
  const displayTitle =
    title && title.length > 0 && title.length <= 80
      ? title
      : 'Your Study Session';

  if (process.env.NODE_ENV !== 'production') {
    console.log('[MasteryView] quizResults:', quizResults);
    console.log('[MasteryView] feynmanResult:', feynmanResult);
    console.log('[MasteryView] masteryScore:', masteryScore, '(raw:', rawScore, ')');
    console.log('[MasteryView] title from store:', JSON.stringify(title));
    console.log('[MasteryView] displayTitle:', displayTitle);
    console.log('[MasteryView] concepts count:', concepts.length);
  }

  const feynmanConceptId = useMemo(
    () => concepts.find((c) => c.title === feynmanResult.conceptTitle)?.id,
    [concepts, feynmanResult.conceptTitle]
  );

  const struggledSet = useMemo(
    () =>
      new Set<string>([
        ...quizResults.struggledConceptIds,
        ...(feynmanResult.score < 7 && feynmanConceptId ? [feynmanConceptId] : []),
      ]),
    [quizResults.struggledConceptIds, feynmanResult.score, feynmanConceptId]
  );

  const weakConcepts = useMemo(
    () => concepts.filter((c) => struggledSet.has(c.id)),
    [concepts, struggledSet]
  );
  const strongConcepts = useMemo(
    () => concepts.filter((c) => !struggledSet.has(c.id)),
    [concepts, struggledSet]
  );

  const style = getMasteryStyle(masteryScore);

  // ── Animation state ───────────────────────────────────────────────────────
  const [animated, setAnimated] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!animated) return;
    let current = 0;
    const target = masteryScore;
    const steps = 70;
    const timer = setInterval(() => {
      current += target / steps;
      if (current >= target) {
        setDisplayScore(target);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.round(current));
      }
    }, 2000 / steps);
    return () => clearInterval(timer);
  }, [animated, masteryScore]);

  // ── AI content ────────────────────────────────────────────────────────────
  const [studyRec, setStudyRec] = useState('');
  const [studyRecLoading, setStudyRecLoading] = useState(true);
  const [schedule, setSchedule] = useState<ScheduleDay[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);

  useEffect(() => {
    const weakList =
      weakConcepts.length > 0
        ? weakConcepts.map((c) => c.title).join(', ')
        : 'all concepts covered';

    // Study recommendation
    callAI(
      'You are an encouraging, practical study coach.',
      `Based on these weak concepts: ${weakList}. Give ONE specific, actionable study recommendation in 2 sentences. Be encouraging.`
    )
      .then((r) => { setStudyRec(r as string); setStudyRecLoading(false); })
      .catch(() => {
        setStudyRec(
          'The Feynman technique you just practiced is one of the most powerful learning tools available. Keep explaining concepts out loud until the gaps disappear — clarity in teaching means clarity in understanding.'
        );
        setStudyRecLoading(false);
      });

    // Spaced repetition schedule
    callAI(
      'You are a learning expert who creates effective study schedules.',
      `Create a 7-day spaced repetition review schedule for a student who is weak in these concepts: ${weakList}. Return JSON: { "schedule": [ { "day": 1, "date": "Tomorrow", "concepts": ["..."], "activity": "..." }, ... ] }`,
      true
    )
      .then((r) => {
        const parsed = r as unknown as { schedule?: ScheduleDay[] };
        setSchedule(Array.isArray(parsed.schedule) ? parsed.schedule.slice(0, 7) : []);
        setScheduleLoading(false);
      })
      .catch(() => { setSchedule([]); setScheduleLoading(false); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Concept explanation ───────────────────────────────────────────────────
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [fetchingId, setFetchingId] = useState<string | null>(null);

  const handleConceptClick = useCallback(
    async (concept: Concept) => {
      if (!struggledSet.has(concept.id)) return;
      if (expandedId === concept.id) { setExpandedId(null); return; }
      setExpandedId(concept.id);
      if (explanations[concept.id]) return;
      setFetchingId(concept.id);
      try {
        const text = await callAI(
          'You are a clear, encouraging educator.',
          `Explain "${concept.title}" clearly and simply. Use an analogy if helpful. Keep it under 120 words.`
        );
        setExplanations((prev) => ({ ...prev, [concept.id]: text as string }));
      } catch {
        setExplanations((prev) => ({ ...prev, [concept.id]: concept.shortDescription }));
      } finally {
        setFetchingId(null);
      }
    },
    [struggledSet, expandedId, explanations]
  );

  // ── Share ─────────────────────────────────────────────────────────────────
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const text = `I scored ${masteryScore}% mastery on "${displayTitle}" using Mentor.AI!\n\nQuiz: ${quizResults.score}/${quizResults.total} ✓  |  Feynman Test: ${feynmanResult.score}/10 🧠\n\nTry it at mentor.ai`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="view-enter flex flex-col gap-6">

      {/* Step badge + back */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 bg-success/10 text-success text-xs font-semibold px-3 py-1.5 rounded-full tracking-wide uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          Step 4 of 4 — Mastery Dashboard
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
          Back
        </motion.button>
      </div>

      {/* ── HERO: mastery ring ─────────────────────────────────────────────── */}
      <div className={`relative overflow-hidden bg-white rounded-2xl border border-stone-200 shadow-sm p-7`}>
        {/* Subtle gradient wash behind ring */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-[0.06]"
          style={{ background: `radial-gradient(circle, ${style.hex} 0%, transparent 70%)` }}
        />

        <div className="relative flex flex-col sm:flex-row items-center gap-8">
          {/* Ring + overlaid score */}
          <div className="relative flex-shrink-0">
            <MasteryRing
              score={masteryScore}
              animated={animated}
              hex={style.hex}
              trackColor={style.ringTrack ?? '#f0f0ef'}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-[44px] font-semibold tabular-nums leading-none ${style.textClass}`}
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                {displayScore}%
              </span>
              <span className={`text-xs font-semibold mt-1.5 uppercase tracking-widest ${style.textClass}`}>
                {style.label}
              </span>
            </div>
          </div>

          {/* Right side details */}
          <div className="flex-1 text-center sm:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-400 mb-1">
              Overall Mastery
            </p>
            <h1
              className="text-2xl sm:text-3xl font-semibold text-stone-900 leading-tight mb-5"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              {displayTitle}
            </h1>

            {/* Score trio */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'Quiz', value: `${quizResults.score}/${quizResults.total}`, sub: `×50%` },
                { label: 'Feynman', value: `${feynmanResult.score}/10`, sub: `×50%` },
                { label: 'Strong', value: `${strongConcepts.length}/${concepts.length}`, sub: 'concepts' },
              ].map((stat) => (
                <div key={stat.label} className="bg-stone-50 rounded-xl p-3 border border-stone-100 text-center sm:text-left">
                  <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wide mb-0.5">
                    {stat.label}
                  </p>
                  <p
                    className="text-lg font-semibold text-stone-900 leading-tight"
                    style={{ fontFamily: 'var(--font-fraunces), serif' }}
                  >
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── CONCEPT GRID ──────────────────────────────────────────────────── */}
      <div className="reveal-d1">
        <div className="flex items-center justify-between mb-3">
          <h2
            className="text-sm font-semibold text-stone-700"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Concept Breakdown
          </h2>
          <div className="flex items-center gap-3 text-[11px] text-stone-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success inline-block" />
              {strongConcepts.length} mastered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
              {weakConcepts.length} to review
            </span>
          </div>
        </div>

        <motion.div
          variants={staggerFast}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"
        >
          {concepts.map((concept) => {
            const isStruggled = struggledSet.has(concept.id);
            const isExpanded = expandedId === concept.id;
            const explanation = explanations[concept.id];
            const isFetching = fetchingId === concept.id;

            return (
              <motion.div key={concept.id} variants={scaleIn} className="flex flex-col">
                <motion.button
                  onClick={() => handleConceptClick(concept)}
                  disabled={!isStruggled}
                  whileHover={isStruggled ? btnHover : {}}
                  whileTap={isStruggled ? btnTap : {}}
                  className={[
                    'flex items-center gap-3 px-4 py-3 border text-left transition-all duration-200',
                    isExpanded ? 'rounded-t-xl border-b-0' : 'rounded-xl',
                    isStruggled
                      ? 'bg-white border-amber-200 hover:border-amber-300 hover:bg-amber-50/40 cursor-pointer active:scale-[0.99]'
                      : 'bg-white border-stone-200 cursor-default',
                  ].join(' ')}
                >
                  {/* Status icon */}
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isStruggled ? 'bg-amber-100' : 'bg-success/15'
                    }`}
                  >
                    {isStruggled ? (
                      <svg className="w-3 h-3 text-amber-500" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.34 16a2 2 0 001.73 3z" />
                      </svg>
                    ) : (
                      <svg className="w-3 h-3 text-success" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>

                  <p
                    className={`text-[13px] font-semibold leading-snug flex-1 truncate ${
                      isStruggled ? 'text-amber-800' : 'text-stone-700'
                    }`}
                  >
                    {concept.title}
                  </p>

                  {isStruggled && (
                    <svg
                      className={`w-3.5 h-3.5 text-amber-400 flex-shrink-0 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </motion.button>

                {/* Expanded explanation */}
                <AnimatePresence>
                  {isExpanded && isStruggled && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className="overflow-hidden border border-amber-200 border-t-0 rounded-b-xl bg-amber-50"
                    >
                      <div className="px-4 py-3.5">
                        {isFetching ? (
                          <div className="space-y-1.5">
                            <div className="shimmer h-3 w-full rounded" />
                            <div className="shimmer h-3 w-[85%] rounded" />
                            <div className="shimmer h-3 w-full rounded" />
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            <p
                              className="text-[12.5px] text-amber-900 leading-[1.75] flex-1"
                              style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                            >
                              {explanation || concept.shortDescription}
                            </p>
                            {explanation && <SpeakerButton text={explanation} />}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* ── STUDY RECOMMENDATION ───────────────────────────────────────────── */}
      <div className="reveal-d2 bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center flex-shrink-0 shadow-sm shadow-primary/30">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div className="flex-1">
          <p className="text-[11px] font-semibold text-primary uppercase tracking-widest mb-1.5">
            What to study next
          </p>
          {studyRecLoading ? (
            <div className="space-y-1.5">
              <div className="shimmer h-3.5 w-full rounded" />
              <div className="shimmer h-3.5 w-4/5 rounded" />
            </div>
          ) : (
            <p
              className="text-[13.5px] text-stone-700 leading-[1.75]"
              style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
            >
              {studyRec}
            </p>
          )}
        </div>
      </div>

      {/* ── 7-DAY TIMELINE ─────────────────────────────────────────────────── */}
      <div className="reveal-d3">
        <div className="flex items-center gap-3 mb-5">
          <h2
            className="text-sm font-semibold text-stone-700"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Your 7-Day Review Plan
          </h2>
          <div className="flex-1 h-px bg-stone-200" />
          <span className="text-[11px] text-stone-400 font-medium">spaced repetition</span>
        </div>

        {scheduleLoading ? (
          <TimelineSkeleton />
        ) : schedule.length > 0 ? (
          <div>
            {schedule.map((day, i) => (
              <TimelineDay key={day.day} day={day} isLast={i === schedule.length - 1} index={i} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 p-5 text-center">
            <p className="text-stone-400 text-sm">
              Review the concepts above and try re-explaining them daily for the next week.
            </p>
          </div>
        )}
      </div>

      {/* ── ACTIONS ────────────────────────────────────────────────────────── */}
      <div className="reveal-d4 flex flex-col sm:flex-row gap-3 pb-6">
        {/* Share with tooltip */}
        <div className="flex-1 relative">
          <AnimatePresence>
            {copied && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-success text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Copied!
              </motion.div>
            )}
          </AnimatePresence>
          <motion.button
            onClick={handleShare}
            whileHover={btnHover}
            whileTap={btnTap}
            className={[
              'w-full flex items-center justify-center gap-2.5 font-semibold py-3.5 rounded-xl transition-all duration-200 text-sm border',
              copied
                ? 'bg-success/10 border-success text-success'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50 hover:border-stone-300',
            ].join(' ')}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share my results
          </motion.button>
        </div>

        {/* Start over */}
        <motion.button
          onClick={onReset}
          whileHover={btnHover}
          whileTap={btnTap}
          className="flex-1 flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md text-sm group"
        >
          <svg className="w-4 h-4 transition-transform group-hover:-rotate-45 duration-300" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Start a new topic
        </motion.button>
      </div>

    </div>
  );
}
