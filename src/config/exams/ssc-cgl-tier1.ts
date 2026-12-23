import type { ExamConfig } from '../../engine/types';

/** Exam pattern only. Questions live in src/data/questions/ssc-cgl-tier1/. */
export const sscCglTier1: ExamConfig = {
  id: 'ssc-cgl-tier1',
  name: 'SSC CGL Tier 1',
  description: 'Combined Graduate Level, Tier 1 pattern: 4 sections with a timer for each section.',
  sections: [
    { id: 'reasoning', name: 'General Intelligence & Reasoning', shortName: 'Reasoning', icon: 'reasoning', questionCount: 25, durationMinutes: 15 },
    { id: 'general-awareness', name: 'General Awareness', shortName: 'Awareness', icon: 'awareness', questionCount: 25, durationMinutes: 15 },
    { id: 'quantitative-aptitude', name: 'Quantitative Aptitude', shortName: 'Quant', icon: 'maths', questionCount: 25, durationMinutes: 15 },
    { id: 'english', name: 'English Comprehension', shortName: 'English', icon: 'language', questionCount: 25, durationMinutes: 15 },
  ],
  marking: { correct: 2, wrong: -0.5, unattempted: 0 },
  shuffleQuestions: false,
  shuffleOptions: false,
};
