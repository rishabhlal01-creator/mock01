import type { ExamConfig, Question } from '../../engine/types';
import { sscCglTier1 } from './ssc-cgl-tier1';
import cglReasoning from '../../data/questions/ssc-cgl-tier1/reasoning.json';
import cglAwareness from '../../data/questions/ssc-cgl-tier1/general-awareness.json';
import cglQuant from '../../data/questions/ssc-cgl-tier1/quantitative-aptitude.json';
import cglEnglish from '../../data/questions/ssc-cgl-tier1/english.json';
import cglTips from '../../data/topics/ssc-cgl-tier1.json';

export interface ExamEntry {
  config: ExamConfig;
  /**
   * Returns the exam's questions. Async so a large bank can later be loaded
   * on demand with import(); small banks are simply bundled.
   */
  loadQuestions: () => Promise<Question[]>;
  /** What to practise for each topic, shown on the analytics screen. */
  practiceTips: Record<string, string>;
}

/** Every exam the app offers. Add a new exam by adding an entry here. */
export const exams: ExamEntry[] = [
  {
    config: sscCglTier1,
    loadQuestions: async () => [cglReasoning, cglAwareness, cglQuant, cglEnglish].flat() as Question[],
    practiceTips: cglTips,
  },
];

export function getExam(id: string): ExamEntry | undefined {
  return exams.find((e) => e.config.id === id);
}
