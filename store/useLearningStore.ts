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
  topic: string;
  concepts: Concept[];
  quizResults: QuizResults | null;
  feynmanResult: FeynmanResult | null;
  setTopic: (topic: string) => void;
  setConcepts: (concepts: Concept[]) => void;
  setQuizResults: (results: QuizResults) => void;
  setFeynmanResult: (result: FeynmanResult) => void;
  reset: () => void;
}

export const useLearningStore = create<LearningState>((set) => ({
  topic: '',
  concepts: [],
  quizResults: null,
  feynmanResult: null,
  setTopic: (topic) => set({ topic }),
  setConcepts: (concepts) => set({ concepts }),
  setQuizResults: (quizResults) => set({ quizResults }),
  setFeynmanResult: (feynmanResult) => set({ feynmanResult }),
  reset: () => set({ topic: '', concepts: [], quizResults: null, feynmanResult: null }),
}));
