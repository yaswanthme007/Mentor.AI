'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLearningStore } from '@/store/useLearningStore';
import { fadeUp, stagger, btnHover, btnTap } from '@/lib/motion';

type PdfStatus = 'idle' | 'loading' | 'done' | 'error';

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pages.push((content.items as any[]).map((item) => item.str ?? '').join(' '));
  }
  return pages.join('\n\n');
}

export default function InputView({ onNext }: { onNext: () => void }) {
  const [text, setText]           = useState('');
  const [pdfStatus, setPdfStatus] = useState<PdfStatus>('idle');
  const [ytOpen, setYtOpen]       = useState(false);
  const [ytText, setYtText]       = useState('');
  const [cardFocused, setCardFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setTopic } = useLearningStore();

  const handlePdfUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfStatus('loading');
    try {
      const extracted = await extractPdfText(file);
      setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${extracted}` : extracted));
      setPdfStatus('done');
    } catch {
      setPdfStatus('error');
    }
    e.target.value = '';
  }, []);

  const appendYouTube = () => {
    const trimmed = ytText.trim();
    if (!trimmed) return;
    setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${trimmed}` : trimmed));
    setYtText('');
    setYtOpen(false);
  };

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setIsLoading(true);
    setTopic(trimmed);
    await new Promise((r) => setTimeout(r, 1500));
    onNext();
  };

  const hasText = !!text.trim();

  return (
    <>
      {/* ── Full-screen loading overlay ── */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 280, damping: 22 }}
              className="flex flex-col items-center gap-5"
            >
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-[3px] border-stone-100" />
                <div className="absolute inset-0 rounded-full border-[3px] border-primary border-t-transparent animate-spin" />
                <div
                  className="absolute inset-[5px] rounded-full border-[2px] border-primary-light border-b-transparent animate-spin"
                  style={{ animationDuration: '0.7s', animationDirection: 'reverse' }}
                />
              </div>
              <div className="text-center">
                <p className="text-xl font-semibold text-stone-800" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
                  Analyzing your material
                </p>
                <p className="text-sm text-stone-400 mt-1.5">Building your concept map…</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Animated floating orbs ── */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <motion.div
          animate={{ x: [0, 22, 0], y: [0, -18, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', repeatType: 'mirror' }}
          className="absolute -top-40 -right-40 w-[550px] h-[550px] rounded-full"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)', opacity: 0.045 }}
        />
        <motion.div
          animate={{ x: [0, -18, 0], y: [0, 26, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', repeatType: 'mirror', delay: 2 }}
          className="absolute -bottom-40 -left-40 w-[450px] h-[450px] rounded-full"
          style={{ background: 'radial-gradient(circle, #14B8A6 0%, transparent 70%)', opacity: 0.035 }}
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.02, 0.04, 0.02] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute top-1/3 left-1/4 w-[300px] h-[300px] rounded-full"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
        />
      </div>

      {/* ── Page content ── */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="flex flex-col items-center gap-7"
      >
        {/* Header */}
        <motion.div variants={fadeUp} className="text-center max-w-xl px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05, type: 'spring', stiffness: 320, damping: 24 }}
            className="inline-flex items-center gap-2 bg-primary/8 text-primary text-[11px] font-semibold px-3.5 py-2 rounded-full mb-5 tracking-wide uppercase"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            The AI tutor that proves you actually learned it.
          </motion.div>
          <h1
            className="text-4xl sm:text-5xl font-semibold text-stone-900 leading-[1.12] mb-4"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            What do you want<br />
            to <span className="text-primary">master</span>?
          </h1>
          <p className="text-stone-400 text-sm leading-relaxed">
            Drop in a topic, lecture notes, or a PDF —<br className="hidden sm:block" />
            we map, quiz, and <em>Feynman-test</em> you until you truly know it.
          </p>
        </motion.div>

        {/* ── Input card ── */}
        <motion.div
          variants={fadeUp}
          className={[
            'w-full max-w-2xl bg-white rounded-2xl border shadow-sm transition-all duration-300',
            cardFocused
              ? 'border-primary/30 shadow-[0_0_0_4px_rgba(13,148,136,0.07)]'
              : 'border-stone-200',
          ].join(' ')}
        >
          <div className="px-6 pt-6 pb-3">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => setCardFocused(true)}
              onBlur={() => setCardFocused(false)}
              rows={8}
              placeholder="Paste a topic, your study notes, or a lecture transcript…"
              className="w-full resize-none text-stone-800 placeholder-stone-300 text-[15px] leading-7 focus:outline-none bg-transparent"
              style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
            />
          </div>

          <div className="mx-6 h-px bg-stone-100" />

          {/* Empty-state flow hint */}
          <AnimatePresence>
            {!text && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mx-6 overflow-hidden"
              >
                <div className="flex items-center justify-center gap-2 text-[11px] text-stone-200 select-none py-2.5">
                  {['Map', 'Quiz', 'Feynman', 'Mastery'].map((label, i) => (
                    <span key={label} className="flex items-center gap-2">
                      <span className="font-semibold">{label}</span>
                      {i < 3 && (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                        </svg>
                      )}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom tray */}
          <div className="px-5 py-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {/* PDF upload */}
              <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handlePdfUpload} />
              <motion.button
                onClick={() => fileInputRef.current?.click()}
                disabled={pdfStatus === 'loading'}
                whileHover={btnHover}
                whileTap={btnTap}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 hover:text-primary border border-stone-200 hover:border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {pdfStatus === 'loading' ? (
                  <><div className="w-3 h-3 rounded-full border-2 border-stone-200 border-t-primary animate-spin flex-shrink-0" />Extracting…</>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Upload PDF
                  </>
                )}
              </motion.button>

              <AnimatePresence>
                {pdfStatus === 'done' && (
                  <motion.span initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    PDF loaded
                  </motion.span>
                )}
                {pdfStatus === 'error' && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="text-[11px] font-semibold text-alert">
                    Extraction failed — try another file
                  </motion.span>
                )}
              </AnimatePresence>

              {/* YouTube toggle */}
              <motion.button
                onClick={() => setYtOpen((o) => !o)}
                whileHover={btnHover}
                whileTap={btnTap}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 hover:text-primary border border-stone-200 hover:border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-all duration-200"
              >
                <span className="text-[13px]">📋</span>
                Paste a YouTube transcript
                <motion.svg
                  animate={{ rotate: ytOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="w-3 h-3"
                  fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </motion.svg>
              </motion.button>

              {text.length > 0 && (
                <span className="ml-auto text-[11px] text-stone-300 tabular-nums">
                  {text.length.toLocaleString()} chars
                </span>
              )}
            </div>

            {/* YouTube collapsible */}
            <AnimatePresence>
              {ytOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="rounded-xl border border-stone-100 bg-stone-50 p-4 space-y-3">
                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      On YouTube, click the three-dot menu → "Show transcript", then copy and paste it here.
                    </p>
                    <textarea
                      value={ytText}
                      onChange={(e) => setYtText(e.target.value)}
                      rows={5}
                      placeholder="Paste transcript here…"
                      className="w-full resize-none text-stone-700 placeholder-stone-300 text-xs leading-relaxed focus:outline-none bg-white border border-stone-200 rounded-lg px-3 py-2.5 focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all"
                      style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                    />
                    <motion.button
                      onClick={appendYouTube}
                      disabled={!ytText.trim()}
                      whileHover={ytText.trim() ? btnHover : {}}
                      whileTap={ytText.trim() ? btnTap : {}}
                      className="text-[11px] font-semibold text-primary hover:text-primary-dark disabled:text-stone-300 disabled:cursor-not-allowed transition-colors"
                    >
                      + Append to notes
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* ── CTA ── */}
        <motion.div variants={fadeUp} className="w-full max-w-2xl">
          <motion.button
            onClick={handleSubmit}
            disabled={!hasText}
            whileHover={hasText ? btnHover : {}}
            whileTap={hasText ? btnTap : {}}
            className={[
              'w-full flex items-center justify-center gap-2.5 font-semibold py-4 rounded-xl transition-colors duration-200 shadow-sm text-[15px]',
              hasText
                ? 'bg-primary hover:bg-primary-dark text-white hover:shadow-md cta-pulse'
                : 'bg-stone-100 text-stone-300 cursor-not-allowed',
            ].join(' ')}
          >
            Build my learning path
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
          <p className="text-center text-[11px] text-stone-300 mt-3">
            Your content stays private — never stored or shared.
          </p>
        </motion.div>
      </motion.div>
    </>
  );
}
