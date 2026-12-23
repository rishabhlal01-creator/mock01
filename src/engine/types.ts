export interface Topic {
  id: string;
  name: string;
  /** Roughly how many questions a paper has. An estimate, always labelled as one. */
  perPaper: number;
  /** What to cover, for the study plan's first step. */
  learn: string;
  /** One line on how to prepare it. */
  tip: string;
}

export interface SectionConfig {
  id: string;
  name: string;
  /** One word for tight spaces, such as tiles and filters. */
  shortName: string;
  /** Tile icon; see src/components/SectionIcon.tsx for the choices. */
  /** Other names people and platforms use, in lower case. */
  aliases: string[];
  icon: 'reasoning' | 'awareness' | 'maths' | 'language' | 'general';
  questionCount: number;
  durationMinutes: number;
  /** How to practise this section's topics once the basics are clear. */
  method: { practise: string; timed: string; revise: string };
  topics: Topic[];
}

export interface MarkingScheme {
  correct: number;
  /** Negative, e.g. -0.5. */
  wrong: number;
}

export interface ExamConfig {
  id: string;
  name: string;
  sections: SectionConfig[];
  marking: MarkingScheme;
}

export interface TopicResult {
  topicId: string;
  right: number;
  wrong: number;
  skipped: number;
}

export interface SectionResult {
  /** A section id from the exam, or OVERALL when only totals are known. */
  sectionId: string;
  total: number;
  right: number;
  wrong: number;
  /** Minutes used; null when the student doesn't know. */
  minutes: number | null;
  /** Empty when topics were not entered. */
  topics: TopicResult[];
}

export const OVERALL = 'overall';

/** One mock or real exam, as entered by the student. */
export interface Result {
  id: string;
  examId: string;
  kind: 'mock' | 'real';
  platform: string;
  name: string;
  /** Day of the test, YYYY-MM-DD. */
  date: string;
  createdAt: number;
  sections: SectionResult[];
  rank: number | null;
  takers: number | null;
  percentile: number | null;
  /** Answers the student guessed, and how many of those were right. */
  guesses: { total: number; right: number } | null;
}
