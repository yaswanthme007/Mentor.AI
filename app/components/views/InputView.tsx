'use client';

import { useState, useRef, useCallback } from 'react';
import { useLearningStore } from '@/store/useLearningStore';

type PdfStatus = 'idle' | 'loading' | 'done' | 'error';

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Each item is TextItem | TextMarkedContent; only TextItem has .str
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pageText = (content.items as any[])
      .map((item) => item.str ?? '')
      .join(' ');
    pages.push(pageText);
  }
  return pages.join('\n\n');
}

export default function InputView({ onNext }: { onNext: () => void }) {
  const [text, setText] = useState('');
  const [pdfStatus, setPdfStatus] = useState<PdfStatus>('idle');
  const [ytOpen, setYtOpen] = useState(false);
  const [ytText, setYtText] = useState('');
  const [cardFocused, setCardFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setTopic } = useLearningStore();

  const handlePdfUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setPdfStatus('loading');
      try {
        const extracted = await extractPdfText(file);
        setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${extracted}` : extracted));
        setPdfStatus('done');
      } catch (err) {
        console.error('PDF extraction error:', err);
        setPdfStatus('error');
      }
      e.target.value = '';
    },
    []
  );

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
    await new Promise((r) => setTimeout(r, 1600));
    onNext();
  };

  return (
    <>
      {/* ── Full-screen loading overlay ── */}
      {isLoading && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/85 backdrop-blur-md">
          <div className="flex flex-col items-center gap-5">
            {/* Layered ring spinner */}
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 rounded-full border-[3px] border-stone-100" />
              <div className="absolute inset-0 rounded-full border-[3px] border-primary border-t-transparent animate-spin" />
              <div
                className="absolute inset-[5px] rounded-full border-[2px] border-primary-light border-b-transparent animate-spin"
                style={{ animationDuration: '0.7s', animationDirection: 'reverse' }}
              />
            </div>
            <div className="text-center">
              <p
                className="text-xl font-semibold text-stone-800"
                style={{ fontFamily: 'var(--font-fraunces), serif' }}
              >
                Analyzing your material
              </p>
              <p className="text-sm text-stone-400 mt-1.5">
                Building your concept map…
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Page content ── */}
      <div className="view-enter flex flex-col items-center gap-7">

        {/* Header */}
        <div className="text-center max-w-xl px-4">
          <div className="inline-flex items-center gap-2 bg-primary/8 text-primary text-[11px] font-semibold px-3.5 py-2 rounded-full mb-5 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            The AI tutor that proves you actually learned it.
          </div>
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
        </div>

        {/* ── Input card ── */}
        <div
          className={[
            'w-full max-w-2xl bg-white rounded-2xl border shadow-sm transition-all duration-300',
            cardFocused
              ? 'border-primary/30 shadow-[0_0_0_4px_rgba(13,148,136,0.07)]'
              : 'border-stone-200',
          ].join(' ')}
        >
          {/* Main textarea */}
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

          {/* Thin rule */}
          <div className="mx-6 h-px bg-stone-100" />

          {/* Empty-state flow hint */}
          {!text && (
            <div className="mx-6 mb-3 flex items-center justify-center gap-2 text-[11px] text-stone-200 select-none">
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
          )}

          {/* Bottom tray */}
          <div className="px-5 py-4 flex flex-col gap-3">

            {/* Option buttons + char count */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* PDF upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handlePdfUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={pdfStatus === 'loading'}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 hover:text-primary border border-stone-200 hover:border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {pdfStatus === 'loading' ? (
                  <>
                    <div className="w-3 h-3 rounded-full border-2 border-stone-200 border-t-primary animate-spin flex-shrink-0" />
                    Extracting…
                  </>
                ) : (
                  <>
                    <svg
                      className="w-3.5 h-3.5 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Upload PDF
                  </>
                )}
              </button>

              {pdfStatus === 'done' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  PDF loaded
                </span>
              )}

              {pdfStatus === 'error' && (
                <span className="text-[11px] font-semibold text-alert">
                  Extraction failed — try another file
                </span>
              )}

              {/* YouTube toggle */}
              <button
                onClick={() => setYtOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 hover:text-primary border border-stone-200 hover:border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-all duration-200"
              >
                <span className="text-[13px]">📋</span>
                Paste a YouTube transcript
                <svg
                  className={[
                    'w-3 h-3 transition-transform duration-200',
                    ytOpen ? 'rotate-180' : '',
                  ].join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Char count — pushed right */}
              {text.length > 0 && (
                <span className="ml-auto text-[11px] text-stone-300 tabular-nums">
                  {text.length.toLocaleString()} chars
                </span>
              )}
            </div>

            {/* YouTube collapsible */}
            {ytOpen && (
              <div className="slide-down rounded-xl border border-stone-100 bg-stone-50 p-4 space-y-3">
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  On YouTube, click the three-dot menu below the video → "Show transcript", then copy and paste it here.
                  We don't fetch directly to avoid CORS issues.
                </p>
                <textarea
                  value={ytText}
                  onChange={(e) => setYtText(e.target.value)}
                  rows={5}
                  placeholder="Paste transcript here…"
                  className="w-full resize-none text-stone-700 placeholder-stone-300 text-xs leading-relaxed focus:outline-none bg-white border border-stone-200 rounded-lg px-3 py-2.5 focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all"
                  style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                />
                <button
                  onClick={appendYouTube}
                  disabled={!ytText.trim()}
                  className="text-[11px] font-semibold text-primary hover:text-primary-dark disabled:text-stone-300 disabled:cursor-not-allowed transition-colors"
                >
                  + Append to notes
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── CTA ── */}
        <div className="w-full max-w-2xl">
          <button
            onClick={handleSubmit}
            disabled={!text.trim()}
            className="w-full group flex items-center justify-center gap-2.5 bg-primary hover:bg-primary-dark disabled:bg-stone-100 disabled:text-stone-300 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.99] text-[15px]"
          >
            Build my learning path
            <svg
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-disabled:translate-x-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <p className="text-center text-[11px] text-stone-300 mt-3">
            Your content stays private — never stored or shared.
          </p>
        </div>

      </div>
    </>
  );
}
