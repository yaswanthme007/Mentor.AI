'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AppBar from './components/AppBar';
import InputView from './components/views/InputView';
import MapView from './components/views/MapView';
import PracticeView from './components/views/PracticeView';
import MasteryView from './components/views/MasteryView';
import { useLearningStore } from '@/store/useLearningStore';
import { pageVariants } from '@/lib/motion';

type Step = 0 | 1 | 2 | 3;

export default function Home() {
  const [step, setStep] = useState<Step>(0);
  const reset = useLearningStore((s) => s.reset);

  const next        = () => setStep((s) => Math.min(s + 1, 3) as Step);
  const back        = () => setStep((s) => Math.max(s - 1, 0) as Step);
  const handleReset = () => { reset(); setStep(0 as Step); };

  return (
    <>
      <AppBar currentStep={step} />

      <main className="pt-16 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-14">
          {/* Ambient background orbs — rendered once, never change */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div
              className="absolute -top-32 -right-32 w-[600px] h-[600px] rounded-full opacity-[0.04]"
              style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
            />
            <div
              className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full opacity-[0.03]"
              style={{ background: 'radial-gradient(circle, #14B8A6 0%, transparent 70%)' }}
            />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              variants={pageVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {step === 0 && <InputView onNext={next} />}
              {step === 1 && <MapView onNext={next} onBack={back} />}
              {step === 2 && <PracticeView onNext={next} onBack={back} />}
              {step === 3 && <MasteryView onBack={back} onReset={handleReset} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </>
  );
}
