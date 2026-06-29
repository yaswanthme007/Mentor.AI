'use client';

import { useEffect, useState, useCallback } from 'react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  type Node,
  type Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from '@dagrejs/dagre';
import { AnimatePresence, motion } from 'framer-motion';
import { callAI } from '@/lib/ai';
import { useLearningStore, type Concept } from '@/store/useLearningStore';
import ConceptNode from '../ConceptNode';
import SpeakerButton from '../SpeakerButton';
import { btnHover, btnTap } from '@/lib/motion';

// ── Constants ─────────────────────────────────────────────────────────────────
const NODE_W = 220;
const NODE_H = 100;
const nodeTypes = { concept: ConceptNode };

// ── Dagre auto-layout ─────────────────────────────────────────────────────────
function applyDagreLayout(nodes: Node[], edges: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', ranksep: 90, nodesep: 45 });
  nodes.forEach((n) => g.setNode(n.id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return nodes.map((n) => {
    const pos = g.node(n.id);
    return { ...n, position: { x: pos.x - NODE_W / 2, y: pos.y - NODE_H / 2 } };
  });
}

// ── Skeleton loaders ──────────────────────────────────────────────────────────
function ExplanationSkeleton() {
  return (
    <div className="space-y-2.5 pt-1" aria-label="Loading explanation">
      <div className="shimmer h-3.5 w-full rounded-md" />
      <div className="shimmer h-3.5 w-[92%] rounded-md" />
      <div className="shimmer h-3.5 w-full rounded-md" />
      <div className="shimmer h-3.5 w-[80%] rounded-md" />
      <div className="h-2" />
      <div className="shimmer h-3.5 w-full rounded-md" />
      <div className="shimmer h-3.5 w-[75%] rounded-md" />
    </div>
  );
}

function MapLoadingSkeleton() {
  return (
    <div className="view-enter flex flex-col gap-5">
      <div>
        <div className="shimmer h-5 w-44 rounded-full mb-3" />
        <div className="shimmer h-9 w-60 rounded-lg mb-2" />
        <div className="shimmer h-4 w-52 rounded" />
      </div>
      <div
        className="rounded-2xl border border-stone-200 bg-white shadow-sm flex items-center justify-center"
        style={{ height: 'calc(100vh - 310px)', minHeight: 480 }}
      >
        <div className="flex flex-col items-center gap-5">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-[3px] border-stone-100" />
            <div className="absolute inset-0 rounded-full border-[3px] border-primary border-t-transparent animate-spin" />
            <div
              className="absolute inset-[5px] rounded-full border-[2px] border-primary-light border-b-transparent animate-spin"
              style={{ animationDuration: '0.75s', animationDirection: 'reverse' }}
            />
          </div>
          <div className="text-center">
            <p
              className="text-[15px] font-semibold text-stone-800"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              Mapping your knowledge
            </p>
            <p className="text-xs text-stone-400 mt-1.5">
              Identifying concepts and relationships…
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
interface AIMapResponse {
  title?: string;
  concepts: Concept[];
  relationships: { source: string; target: string; label: string }[];
}

const LANGUAGES = ['English', 'Spanish', 'French', 'Hindi', 'Japanese', 'German', 'Mandarin'];

export default function MapView({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { topic, setConcepts, setTitle } = useLearningStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [conceptList, setConceptList] = useState<Concept[]>([]);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  // Side panel
  const [selected, setSelected] = useState<Concept | null>(null);
  const [explanation, setExplanation] = useState('');
  const [explainLoading, setExplainLoading] = useState(false);
  const [eli5, setEli5] = useState(false);
  const [language, setLanguage] = useState('English');

  // ── Fetch explanation ──────────────────────────────────────────────────────
  const fetchExplanation = useCallback(
    async (concept: Concept, isEli5: boolean, lang: string) => {
      setExplanation('');
      setExplainLoading(true);

      let userMsg: string;
      if (isEli5) {
        userMsg = `Explain "${concept.title}" like I'm 5 years old, using a simple analogy a child would understand.`;
      } else if (lang !== 'English') {
        userMsg = `Explain "${concept.title}" in ${lang}, simply and clearly for a student. Keep it concise.`;
      } else {
        userMsg = `Explain "${concept.title}" clearly for a student. Use an analogy if helpful. Keep it under 150 words.`;
      }

      try {
        const result = await callAI(
          'You are a clear, engaging educator who explains concepts simply and memorably.',
          userMsg
        );
        setExplanation(result as string);
      } catch {
        setExplanation('Could not load explanation. Please try again.');
      } finally {
        setExplainLoading(false);
      }
    },
    []
  );

  // ── Generate concept map on mount / retry ───────────────────────────────
  useEffect(() => {
    if (!topic) return;

    (async () => {
      setMapLoading(true);
      setMapError('');
      setNodes([]);
      setEdges([]);
      try {
        const raw = (await callAI(
          `You are an expert educator. Analyze the given topic or material and return JSON with this exact structure: { "title": "3-6 word subject name (e.g. 'How Photosynthesis Works')", "concepts": [{ "id": "c1", "title": "...", "shortDescription": "one sentence" }], "relationships": [{ "source": "c1", "target": "c2", "label": "leads to" }] }. Include 6-10 key concepts a student must understand.`,
          topic,
          true
        )) as unknown as AIMapResponse;

        const concepts = Array.isArray(raw.concepts) ? raw.concepts : [];
        const rels = Array.isArray(raw.relationships) ? raw.relationships : [];

        // Derive display title — NEVER use raw topic text as a fallback.
        // Priority: AI-provided title → first concept title → generic fallback.
        const aiTitle = typeof raw.title === 'string' ? raw.title.trim() : '';
        const derivedTitle =
          aiTitle.length > 0 && aiTitle.length <= 80
            ? aiTitle
            : concepts[0]?.title ?? 'Your Study Session';
        setTitle(derivedTitle);

        setConceptList(concepts);
        setConcepts(concepts);

        const rfNodes: Node[] = concepts.map((c, i) => ({
          id: c.id,
          type: 'concept',
          data: { title: c.title, shortDescription: c.shortDescription, animDelay: i * 0.055 },
          position: { x: 0, y: 0 },
        }));

        const rfEdges: Edge[] = rels.map((r, i) => ({
          id: `e-${i}`,
          source: r.source,
          target: r.target,
          label: r.label,
          type: 'smoothstep',
          style: { stroke: '#B7B0A8', strokeWidth: 2 },
          labelStyle: {
            fontSize: 10,
            fill: '#78716C',
            fontFamily: 'var(--font-jakarta), sans-serif',
            fontWeight: 600,
          },
          labelBgStyle: { fill: '#FFFFFF', fillOpacity: 0.92 },
          labelBgPadding: [5, 7] as [number, number],
          labelBgBorderRadius: 4,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#B7B0A8',
            width: 16,
            height: 16,
          },
        }));

        const layoutedNodes = applyDagreLayout(rfNodes, rfEdges);
        setNodes(layoutedNodes);
        setEdges(rfEdges);
      } catch (err) {
        console.error('Map generation error:', err);
        setMapError('Failed to generate concept map. Please go back and try again.');
      } finally {
        setMapLoading(false);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, retryCount]);

  // ── Node click ────────────────────────────────────────────────────────────
  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const concept = conceptList.find((c) => c.id === node.id);
      if (!concept) return;
      if (selected?.id === concept.id) return; // already open
      setSelected(concept);
      setEli5(false);
      setLanguage('English');
      fetchExplanation(concept, false, 'English');
    },
    [conceptList, selected, fetchExplanation]
  );

  const closePanel = () => {
    setSelected(null);
    setExplanation('');
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  };

  const handleEli5Toggle = () => {
    if (!selected) return;
    const next = !eli5;
    setEli5(next);
    fetchExplanation(selected, next, language);
  };

  const handleLanguageChange = (lang: string) => {
    if (!selected) return;
    setLanguage(lang);
    setEli5(false);
    fetchExplanation(selected, false, lang);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  if (mapLoading) return <MapLoadingSkeleton />;

  if (mapError) {
    return (
      <div className="view-enter flex flex-col items-center gap-5 text-center py-24">
        <div className="w-12 h-12 rounded-full bg-alert/10 flex items-center justify-center">
          <svg className="w-5 h-5 text-alert" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.34 16a2 2 0 001.73 3z" />
          </svg>
        </div>
        <div>
          <p className="text-stone-700 font-semibold text-sm mb-1">Could not generate concept map</p>
          <p className="text-stone-400 text-xs">Check your connection or try again.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setRetryCount((n) => n + 1)}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 shadow-sm"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Try again
          </button>
          <button
            onClick={onBack}
            className="text-sm text-stone-400 hover:text-stone-600 transition-colors"
          >
            ← Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="view-enter flex flex-col gap-4">
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-3 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Step 2 of 4 — Knowledge Map
          </div>
          <h1
            className="text-3xl font-semibold text-stone-900 leading-tight"
            style={{ fontFamily: 'var(--font-fraunces), serif' }}
          >
            Your Concept Map
          </h1>
          <p className="text-stone-400 text-sm mt-1">
            {conceptList.length} key concepts — click any node to explore it
          </p>
        </div>
        <button
          onClick={onBack}
          className="text-xs text-stone-400 hover:text-stone-600 flex items-center gap-1.5 mt-1 transition-colors flex-shrink-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Change topic
        </button>
      </div>

      {/* ── Canvas + side panel ── */}
      <div
        className="relative rounded-2xl border border-stone-200 overflow-hidden shadow-sm"
        style={{ height: 'calc(100vh - 310px)', minHeight: 480, background: '#FAFAF8' }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.28, maxZoom: 1.15 }}
          minZoom={0.25}
          maxZoom={2}
          deleteKeyCode={null}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={22}
            size={1.4}
            color="#DEDAD6"
          />
          <Controls
            showInteractive={false}
            style={{
              background: 'white',
              border: '1px solid #E7E5E4',
              borderRadius: 10,
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            }}
          />
          <MiniMap
            nodeColor="#0D9488"
            maskColor="rgba(247,247,245,0.75)"
            style={{
              border: '1px solid #E7E5E4',
              borderRadius: 10,
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            }}
          />
        </ReactFlow>

        {/* ── Side panel ── */}
        <AnimatePresence>
        {selected && (
          <>
            {/* Mobile backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 bg-black/20 sm:hidden z-10"
              onClick={closePanel}
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '100%', opacity: 0.6 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.6 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="absolute top-0 right-0 h-full w-full sm:w-[360px] bg-white border-l border-stone-200 shadow-2xl flex flex-col z-20"
            >
              {/* Panel header */}
              <div className="px-5 pt-5 pb-4 border-b border-stone-100 flex-shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <h2
                    className="text-[17px] font-semibold text-stone-900 leading-snug"
                    style={{ fontFamily: 'var(--font-fraunces), serif' }}
                  >
                    {selected.title}
                  </h2>
                  <button
                    onClick={closePanel}
                    className="text-stone-400 hover:text-stone-700 flex-shrink-0 mt-0.5 p-1 -mr-1 rounded-lg hover:bg-stone-100 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <p className="text-xs text-stone-400 mt-1.5 leading-relaxed">
                  {selected.shortDescription}
                </p>
              </div>

              {/* Controls row */}
              <div className="px-5 py-3 border-b border-stone-100 flex items-center gap-2 flex-wrap flex-shrink-0">
                {/* ELI5 toggle */}
                <button
                  onClick={handleEli5Toggle}
                  className={[
                    'text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all duration-200',
                    eli5
                      ? 'bg-amber-100 border-amber-300 text-amber-700'
                      : 'bg-stone-50 border-stone-200 text-stone-500 hover:border-stone-300 hover:text-stone-700',
                  ].join(' ')}
                >
                  🧒 ELI5
                </button>

                {/* Language selector */}
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="text-[11px] font-semibold border border-stone-200 rounded-lg px-2 py-1.5 text-stone-500 bg-stone-50 hover:border-stone-300 focus:outline-none focus:border-primary/50 transition-colors cursor-pointer"
                  style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>

                {/* Speaker button — only visible with content */}
                {explanation && !explainLoading && (
                  <SpeakerButton text={explanation} />
                )}

                {/* Active mode badge */}
                {eli5 && (
                  <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
                    ELI5 mode
                  </span>
                )}
              </div>

              {/* Explanation body */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {explainLoading ? (
                  <ExplanationSkeleton />
                ) : (
                  <motion.p
                    key={explanation}
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="text-[13.5px] text-stone-700 leading-[1.85]"
                    style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
                  >
                    {explanation}
                  </motion.p>
                )}
              </div>

              {/* Prompt to explore more */}
              {!explainLoading && explanation && (
                <div className="px-5 py-3 border-t border-stone-100 flex-shrink-0">
                  <p className="text-[11px] text-stone-300">
                    Click another node to compare concepts
                  </p>
                </div>
              )}
            </motion.div>
          </>
        )}
        </AnimatePresence>
      </div>

      {/* ── Bottom nav ── */}
      <div className="flex items-center justify-between pt-1">
        <p className="text-xs text-stone-400">
          {conceptList.length} concepts mapped
          {selected ? ` · ${selected.title} selected` : ' · click a node to explore'}
        </p>
        <motion.button
          onClick={onNext}
          whileHover={btnHover}
          whileTap={btnTap}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold px-7 py-3 rounded-xl transition-colors duration-200 shadow-sm hover:shadow-md text-sm"
        >
          Start practicing
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </motion.button>
      </div>
    </div>
  );
}
