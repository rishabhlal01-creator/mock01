import { OVERALL, type ExamConfig, type MarkingScheme, type Result, type SectionResult } from './types';

export interface Score {
  total: number;
  right: number;
  wrong: number;
  skipped: number;
  attempted: number;
  score: number;
  max: number;
  /** Right ÷ attempted (0–1); 0 when nothing was attempted. */
  accuracy: number;
  /** Attempted ÷ total (0–1). */
  attemptRate: number;
  minutes: number | null;
}

type Counts = Pick<SectionResult, 'total' | 'right' | 'wrong' | 'minutes'>;

export function scoreOf(c: Counts, m: MarkingScheme): Score {
  const attempted = c.right + c.wrong;
  return {
    total: c.total,
    right: c.right,
    wrong: c.wrong,
    skipped: c.total - attempted,
    attempted,
    score: c.right * m.correct + c.wrong * m.wrong,
    max: c.total * m.correct,
    accuracy: attempted ? c.right / attempted : 0,
    attemptRate: c.total ? attempted / c.total : 0,
    minutes: c.minutes,
  };
}

/** The whole test. Time is known only when every section has it. */
export function overall(r: Pick<Result, 'sections'>, m: MarkingScheme): Score {
  const sum = (f: (s: SectionResult) => number) => r.sections.reduce((n, s) => n + f(s), 0);
  const timed = r.sections.length > 0 && r.sections.every((s) => s.minutes !== null);
  return scoreOf(
    {
      total: sum((s) => s.total),
      right: sum((s) => s.right),
      wrong: sum((s) => s.wrong),
      minutes: timed ? sum((s) => s.minutes ?? 0) : null,
    },
    m,
  );
}

/**
 * Works out right and wrong from marks and attempts: two facts, two unknowns.
 * Returns null when no whole-number answer exists, which means a typing slip.
 */
export function fromMarks(marks: number, attempted: number, m: MarkingScheme): { right: number; wrong: number } | null {
  const right = (marks - attempted * m.wrong) / (m.correct - m.wrong);
  const whole = Math.round(right);
  if (Math.abs(right - whole) > 1e-6 || whole < 0 || whole > attempted) return null;
  return { right: whole, wrong: attempted - whole };
}

export function minutesAllowed(sectionId: string, exam: ExamConfig): number {
  if (sectionId === OVERALL) return exam.sections.reduce((n, s) => n + s.durationMinutes, 0);
  return exam.sections.find((s) => s.id === sectionId)?.durationMinutes ?? 0;
}

export function fullMarks(exam: ExamConfig): number {
  return exam.sections.reduce((n, s) => n + s.questionCount, 0) * exam.marking.correct;
}

export function sectionLabel(sectionId: string, exam: ExamConfig): { name: string; shortName: string } {
  return exam.sections.find((s) => s.id === sectionId) ?? { name: 'Whole test', shortName: 'Whole test' };
}
