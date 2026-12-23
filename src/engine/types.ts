/** One question as stored in the JSON question bank. */
export interface Question {
  id: string;
  /** Must match a section id in the exam config. */
  section: string;
  topic: string;
  question: string;
  options: string[];
  /** Index of the correct option, counting from 0. */
  answer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  /** Where the question came from, e.g. "AI-generated". Shown to students. */
  source: string;
}

export interface SectionConfig {
  id: string;
  name: string;
  /** One word for tight spaces, such as tiles and filters. */
  shortName: string;
  /** Tile icon; see src/components/SectionIcon.tsx for the choices. */
  icon: 'reasoning' | 'awareness' | 'maths' | 'language' | 'general';
  /** Target number of questions. Fewer are used if the bank is smaller. */
  questionCount: number;
  durationMinutes: number;
}

export interface MarkingScheme {
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface ExamConfig {
  id: string;
  name: string;
  description: string;
  sections: SectionConfig[];
  marking: MarkingScheme;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

/** A section of a built paper: the questions a student will actually see. */
export interface PaperSection {
  id: string;
  name: string;
  durationMs: number;
  questionIds: string[];
}

/**
 * A paper is a frozen snapshot of the questions for one attempt, so editing
 * the question bank later never changes a past attempt's review.
 */
export interface Paper {
  examId: string;
  sections: PaperSection[];
  questions: Record<string, Question>;
}

export interface Response {
  /** Saved option index, or null when not answered. */
  selected: number | null;
  marked: boolean;
  visited: boolean;
  /** Time spent with this question on screen. */
  timeMs: number;
}

export type SectionStatus = 'upcoming' | 'active' | 'locked';

export interface SectionProgress {
  remainingMs: number;
  status: SectionStatus;
}

export interface Session {
  id: string;
  examId: string;
  createdAt: number;
  updatedAt: number;
  submittedAt: number | null;
  status: 'in-progress' | 'submitted';
  paper: Paper;
  sectionIndex: number;
  /** Index within the current section. */
  questionIndex: number;
  /**
   * Option picked on the current question but not yet saved with
   * Save & Next or Mark for Review. Like the real exam, it is dropped if
   * the student moves to another question without saving.
   */
  draft: number | null;
  responses: Record<string, Response>;
  sections: SectionProgress[];
}

export type PaletteState =
  | 'not-visited'
  | 'not-answered'
  | 'answered'
  | 'marked'
  | 'answered-marked';
