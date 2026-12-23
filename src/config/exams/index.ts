import type { ExamConfig, Question } from '../../engine/types';
import { sscCglTier1 } from './ssc-cgl-tier1';

export interface ExamEntry {
  config: ExamConfig;
  /** Loaded on demand so each exam's questions are a separate download. */
  loadQuestions: () => Promise<Question[]>;
}

/** Every exam the app offers. Add a new exam by adding an entry here. */
export const exams: ExamEntry[] = [
  {
    config: sscCglTier1,
    loadQuestions: async () => {
      const files = await Promise.all([
        import('../../data/questions/ssc-cgl-tier1/reasoning.json'),
        import('../../data/questions/ssc-cgl-tier1/general-awareness.json'),
        import('../../data/questions/ssc-cgl-tier1/quantitative-aptitude.json'),
        import('../../data/questions/ssc-cgl-tier1/english.json'),
      ]);
      return files.flatMap((f) => f.default as Question[]);
    },
  },
];

export function getExam(id: string): ExamEntry | undefined {
  return exams.find((e) => e.config.id === id);
}
