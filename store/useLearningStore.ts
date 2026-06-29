import { create } from 'zustand';

export interface Concept {
  id: string;
  title: string;
  shortDescription: string;
}

export interface QuizResults {
  score: number;
  total: number;
  struggledConceptIds: string[];
}

export interface FeynmanResult {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  tipToImprove: string;
  conceptTitle: string;
}

export interface LearningState {
  topic: string;   // raw user input (may be long transcript)
  title: string;   // short display title derived by AI (3-6 words)
  concepts: Concept[];
  quizResults: QuizResults | null;
  feynmanResult: FeynmanResult | null;
  setTopic: (topic: string) => void;
  setTitle: (title: string) => void;
  setConcepts: (concepts: Concept[]) => void;
  setQuizResults: (results: QuizResults) => void;
  setFeynmanResult: (result: FeynmanResult) => void;
  reset: () => void;
}

export const useLearningStore = create<LearningState>((set) => ({
  topic: '',
  title: '',
  concepts: [],
  quizResults: null,
  feynmanResult: null,
  setTopic: (topic) => set({ topic }),
  setTitle: (title) => set({ title }),
  setConcepts: (concepts) => set({ concepts }),
  setQuizResults: (quizResults) => set({ quizResults }),
  setFeynmanResult: (feynmanResult) => set({ feynmanResult }),
  reset: () => set({ topic: '', title: '', concepts: [], quizResults: null, feynmanResult: null }),
}));
