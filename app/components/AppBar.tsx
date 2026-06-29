'use client';

type Step = 0 | 1 | 2 | 3;

const STEPS = [
  { label: 'Input', num: 1 },
  { label: 'Map', num: 2 },
  { label: 'Practice', num: 3 },
  { label: 'Mastery', num: 4 },
] as const;

export default function AppBar({ currentStep }: { currentStep: Step }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/90 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <span
            className="text-xl font-heading font-semibold tracking-tight text-primary"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Mentor
            <span className="text-stone-800">.</span>
            <span className="text-primary-light">AI</span>
          </span>
          <span className="hidden sm:inline-block h-4 w-px bg-stone-300" />
          <span className="hidden sm:block text-xs text-stone-400 font-body tracking-wide uppercase">
            Adaptive Learning
          </span>
        </div>

        {/* Step Indicator */}
        <nav className="flex items-start gap-0" aria-label="Progress">
          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentStep;
            const isActive = idx === currentStep;
            const isFuture = idx > currentStep;

            return (
              <div key={step.label} className="flex items-start">
                {/* Circle + Label */}
                <div className="flex flex-col items-center min-w-[52px]">
                  <div
                    className={[
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-300',
                      isCompleted
                        ? 'bg-primary text-white'
                        : isActive
                        ? 'bg-primary text-white ring-4 ring-primary/20'
                        : 'bg-stone-100 text-stone-400 ring-1 ring-stone-200',
                    ].join(' ')}
                  >
                    {isCompleted ? (
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    ) : (
                      step.num
                    )}
                  </div>
                  <span
                    className={[
                      'mt-1 text-[10px] font-medium tracking-wide',
                      isActive
                        ? 'text-primary'
                        : isCompleted
                        ? 'text-primary-dark'
                        : 'text-stone-400',
                    ].join(' ')}
                  >
                    {step.label}
                  </span>
                </div>

                {/* Connector line (not after last) */}
                {idx < STEPS.length - 1 && (
                  <div className="flex items-center mt-3.5 px-1">
                    <div
                      className={[
                        'h-px w-8 transition-all duration-500',
                        idx < currentStep ? 'bg-primary' : 'bg-stone-200',
                      ].join(' ')}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
