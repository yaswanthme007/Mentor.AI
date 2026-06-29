'use client';

const STATS = [
  { label: 'Concepts Covered', value: '—', color: 'text-primary' },
  { label: 'Questions Answered', value: '—', color: 'text-violet-600' },
  { label: 'Mastery Score', value: '—%', color: 'text-success' },
  { label: 'Time Spent', value: '—m', color: 'text-amber-600' },
];

export default function MasteryView({ onBack }: { onBack: () => void }) {
  return (
    <div className="view-enter flex flex-col items-center gap-8">
      {/* Header */}
      <div className="text-center max-w-xl">
        <div className="inline-flex items-center gap-2 bg-success/10 text-success text-xs font-semibold px-3 py-1.5 rounded-full mb-4 tracking-wide uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          Step 4 of 4
        </div>
        <h1
          className="text-4xl font-semibold text-stone-900 mb-3 leading-tight"
          style={{ fontFamily: 'var(--font-fraunces), serif' }}
        >
          Mastery Report
        </h1>
        <p className="text-stone-500 text-base leading-relaxed">
          See exactly what you've learned, where you excelled, and where
          to focus next for deeper mastery.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="w-full max-w-2xl grid grid-cols-2 gap-4">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5"
          >
            <p className="text-xs font-medium text-stone-500 mb-1">{stat.label}</p>
            <p className={`text-3xl font-heading font-semibold ${stat.color}`}
               style={{ fontFamily: 'var(--font-fraunces), serif' }}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Progress Card */}
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-semibold text-stone-700">Topic Breakdown</span>
          <div className="shimmer h-4 w-20 rounded" />
        </div>

        <div className="space-y-3">
          {['Foundations', 'Core Concepts', 'Applications', 'Advanced'].map((topic) => (
            <div key={topic}>
              <div className="flex justify-between text-xs text-stone-500 mb-1">
                <span>{topic}</span>
                <span>—%</span>
              </div>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <div className="shimmer h-full rounded-full" style={{ width: '60%' }} />
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-stone-400">
          Detailed mastery analysis will populate after completing practice
        </p>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 bg-white hover:bg-stone-50 text-stone-600 font-semibold px-5 py-3 rounded-xl border border-stone-200 transition-all duration-200 text-sm"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to Practice
        </button>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold px-7 py-3 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.98] text-sm"
        >
          Learn Something New
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
