export interface Topic {
  id: string;
  name: string;
  /** Roughly how many questions a paper has. An estimate, always labelled as one. */
  perPaper: number;
  /** What to cover, for the study plan's first step. */
  learn: string;
  /** One line on how to prepare it. */
  tip: string;
  /** Questions seen in recent papers, as text: "6–15". */
  asked?: string;
  /** This topic's own steps; the section's `method` is used where these are missing. */
  practise?: string;
  timed?: string;
  revise?: string;
  /** The usual way marks are lost here. */
  mistake?: string;
  /** For the order of attempt: quick marks, or a long set. Leave out when in between. */
  speed?: 'quick' | 'slow';
}

export interface SectionConfig {
  id: string;
  name: string;
  /** One word for tight spaces, such as tiles and filters. */
  shortName: string;
  /** Other names people and platforms use, in lower case. */
  aliases: string[];
  /** Tile icon; see src/components/SectionIcon.tsx for the choices. */
  icon: 'reasoning' | 'awareness' | 'maths' | 'language' | 'general';
  questionCount: number;
  durationMinutes: number;
  /** Marks per question. An average when `groups` says questions carry different marks. */
  marking: MarkingScheme;
  /** Set when questions carry different marks: how many carry how much. */
  groups?: MarkGroup[];
  /** What test-prep sites called good attempts in recent papers, and out of how many questions. */
  goodAttempts?: { year: string; from: number; to: number; of: number }[];
  /** How to practise this section's topics once the basics are clear. */
  method: { practise: string; timed: string; revise: string };
  topics: Topic[];
}

export interface MarkingScheme {
  correct: number;
  /** Negative, e.g. -0.5. */
  wrong: number;
}

export interface MarkGroup {
  count: number;
  marks: number;
}

/** An earlier version of the paper, as changes to today's sections. */
export interface OlderPattern {
  id: string;
  name: string;
  changes: Record<string, Pick<SectionConfig, 'questionCount' | 'durationMinutes' | 'marking' | 'groups'>>;
}

/** Lowest score selected, by state and category. */
export interface CutoffTable {
  /** Such as "2025". */
  year: string;
  outOf: number;
  source: string;
  sourceUrl: string;
  categories: string[];
  /** One value per category, in the same order; null where nobody was selected or no post existed. */
  rows: Record<string, (number | null)[]>;
}

export interface ExamConfig {
  id: string;
  name: string;
  /** Today's paper. */
  sections: SectionConfig[];
  /** Names today's pattern, for exams whose paper has changed. Saved with each result. */
  pattern?: { id: string; name: string };
  /** Past papers and old mocks follow these. */
  older?: OlderPattern[];
  /** Share of questions a strong student attempts (0–1). Hard papers expect fewer. */
  fullAttempt: number;
  /** True when each section has its own cut-off, so a high total can't make up for one weak section. */
  sectionCutoffs?: boolean;
  /** Adds what a hard, set-based paper needs: order of attempt, time advice, and a plan for each day. */
  guided?: boolean;
  /** Help for choosing a target score. */
  targetNote: string;
  /** Official lowest selected scores from the last cycle. */
  cutoffs?: CutoffTable;
  /** Shown when the student adds a real exam. */
  realExamNote: string;
  /** The "About this exam" page. */
  about?: About;
}

/** Everything the app claims about an exam: official facts apart from estimates, each with its source. */
export interface About {
  /** Day every link below was last checked. */
  checked: string;
  sources: Record<string, { name: string; url: string }>;
  /** `source` is a key of `sources`. */
  facts: { label: string; text: string; source: string }[];
  estimates: { label: string; text: string; sources: string[] }[];
  unverified: string[];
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
  /**
   * How right and wrong are known. Missing: the student entered them.
   * "attempts": a best guess from marks and attempts. "marks": not known, only the score is.
   */
  basis?: 'attempts' | 'marks';
  /** The score itself, when right and wrong alone can't tell (questions with different marks). */
  marks?: number;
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
  /** Which version of the paper it followed, for exams that have several. */
  pattern?: string;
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
