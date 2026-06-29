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

export interface LearningState {
  topic: string;
  concepts: Concept[];
  quizResults: QuizResults | null;
  setTopic: (topic: string) => void;
  setConcepts: (concepts: Concept[]) => void;
  setQuizResults: (results: QuizResults) => void;
  reset: () => void;
}

export const useLearningStore = create<LearningState>((set) => ({
  topic: '',
  concepts: [],
  quizResults: null,
  setTopic: (topic) => set({ topic }),
  setConcepts: (concepts) => set({ concepts }),
  setQuizResults: (quizResults) => set({ quizResults }),
  reset: () => set({ topic: '', concepts: [], quizResults: null }),
}));
