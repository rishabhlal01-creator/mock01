import { OVERALL, type ExamConfig, type MarkGroup, type MarkingScheme, type Result, type SectionResult } from './types';

export interface Score {
  total: number;
  right: number;
  wrong: number;
  skipped: number;
  attempted: number;
  score: number;
  max: number;
  /** Marks lost, by reason. Together with the score they add up to `max`. `idle` is the penalty for leaving too many. */
  lost: { skipped: number; wrong: number; penalty: number; idle: number };
  /** Right ÷ attempted (0–1); 0 when nothing was attempted. */
  accuracy: number;
  /** Attempted ÷ total (0–1). */
  attemptRate: number;
  minutes: number | null;
}

type Counts = Pick<SectionResult, 'total' | 'right' | 'wrong' | 'marks' | 'minutes'>;

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * What each mistake cost. When the real score is known, the average cost is
 * scaled so that all mistakes together explain exactly the marks lost.
 */
export function lossMarking(c: Counts, m: MarkingScheme): MarkingScheme {
  if (c.marks === undefined) return m;
  const skipped = c.total - c.right - c.wrong;
  const usual = skipped * m.correct + c.wrong * (m.correct - m.wrong);
  if (usual === 0) return m;
  const lost = cents(c.total * m.correct) - c.marks;
  // Only the penalty is uncertain: skipped and missed marks are exact, and it is what remains.
  const penalty = lost - (skipped + c.wrong) * m.correct;
  if (m.penaltyVaries && c.wrong > 0 && penalty > -1e-9) return { ...m, wrong: -penalty / c.wrong };
  const scale = lost / usual;
  return { correct: m.correct * scale, wrong: m.wrong * scale };
}

export function scoreOf(c: Counts, m: MarkingScheme): Score {
  const attempted = c.right + c.wrong;
  const skipped = c.total - attempted;
  const cost = lossMarking(c, m);
  return {
    total: c.total,
    right: c.right,
    wrong: c.wrong,
    skipped,
    attempted,
    score: c.marks ?? c.right * m.correct + c.wrong * m.wrong,
    max: cents(c.total * m.correct),
    lost: { skipped: skipped * cost.correct, wrong: c.wrong * cost.correct, penalty: -c.wrong * cost.wrong, idle: 0 },
    accuracy: attempted ? c.right / attempted : 0,
    attemptRate: c.total ? attempted / c.total : 0,
    minutes: c.minutes,
  };
}

/* ------------------------------- The exam's marks ------------------------------- */

/** The exam as it was when this version of the paper was used. */
export function withPattern(exam: ExamConfig, pattern: string | undefined): ExamConfig {
  const older = exam.older?.find((p) => p.id === pattern);
  if (!older) return exam;
  return {
    ...exam,
    sections: exam.sections.map((s) => ({ ...s, ...older.changes[s.id] })),
    ...(exam.skips && older.freeSkips !== undefined && { skips: { ...exam.skips, free: older.freeSkips } }),
  };
}

/** The sections that make up the score. */
export const mainSections = (exam: ExamConfig) => exam.sections.filter((s) => !s.separate);

/** A result's sections that count towards its score: all of them when it has nothing else. */
export function countedSections(r: Pick<Result, 'sections'>, exam: ExamConfig): SectionResult[] {
  const main = r.sections.filter((s) => !exam.sections.find((x) => x.id === s.sectionId)?.separate);
  return main.length > 0 ? main : r.sections;
}

/** Marks taken off for leaving more than the free number of questions. Only a whole test can be judged. */
export function idlePenalty(skipped: number, exam: ExamConfig): number {
  return exam.skips ? Math.max(0, skipped - exam.skips.free) * exam.skips.marks : 0;
}
const isWhole = (sections: SectionResult[], exam: ExamConfig) => sections.some((s) => s.sectionId === OVERALL) || Boolean(exam.skips?.sections.every((id) => sections.some((s) => s.sectionId === id)));

/** The marking when every question in the exam is worth the same, else null. Only then do right and wrong give an exact score. */
export function oneMarking(exam: ExamConfig): MarkingScheme | null {
  const main = mainSections(exam);
  const first = main[0].marking;
  const same = main.every((s) => !s.groups && s.marking.correct === first.correct && s.marking.wrong === first.wrong);
  return same ? first : null;
}

/** A section's marking, or the average question's for the whole test. */
export function markingOf(sectionId: string, exam: ExamConfig): MarkingScheme {
  const section = exam.sections.find((s) => s.id === sectionId);
  if (section) return section.marking;
  const main = mainSections(exam);
  const questions = main.reduce((n, s) => n + s.questionCount, 0);
  const mean = (k: 'correct' | 'wrong') => main.reduce((n, s) => n + s.questionCount * s.marking[k], 0) / questions;
  return oneMarking(exam) ?? { correct: mean('correct'), wrong: mean('wrong'), ...(main.every((s) => s.marking.penaltyVaries) && { penaltyVaries: true }) };
}

type Group = Required<MarkGroup>;

/** Which marks and penalties the questions carry. */
function groupsOf(sectionId: string, exam: ExamConfig): Group[] {
  const map = new Map<string, Group>();
  for (const s of sectionId === OVERALL ? mainSections(exam) : exam.sections.filter((x) => x.id === sectionId)) {
    const share = -s.marking.wrong / s.marking.correct;
    for (const g of s.groups ?? [{ count: s.questionCount, marks: s.marking.correct }]) {
      const penalty = g.penalty ?? g.marks * share;
      const key = `${g.marks}/${penalty}`;
      map.set(key, { marks: g.marks, penalty, count: (map.get(key)?.count ?? 0) + g.count });
    }
  }
  return [...map.values()];
}

/**
 * The lowest and highest score these answers could have, depending on which
 * questions they were. Both are the same when every question works alike.
 */
export function marksRange(sectionId: string, c: Pick<SectionResult, 'total' | 'right' | 'wrong'>, exam: ExamConfig): { low: number; high: number } {
  const groups = groupsOf(sectionId, exam);
  // A shorter or longer test: assume nothing about how many questions carry what.
  const known = groups.reduce((n, g) => n + g.count, 0) === c.total;
  const spread = (rightOrder: Group[], wrongOrder: Group[]) => {
    const room = new Map(groups.map((g) => [g, known ? g.count : c.total]));
    const place = (n: number, order: Group[], worth: (g: Group) => number) =>
      order.reduce((sum, g) => {
        const here = Math.min(n, room.get(g)!);
        n -= here;
        room.set(g, room.get(g)! - here);
        return sum + here * worth(g);
      }, 0);
    return place(c.right, rightOrder, (g) => g.marks) - place(c.wrong, wrongOrder, (g) => g.penalty);
  };
  // Best case: right answers on the biggest questions, wrong ones where they cost least. Worst case: the reverse.
  const best = [...groups].sort((a, b) => b.marks - a.marks || b.penalty - a.penalty);
  const cheap = [...groups].sort((a, b) => a.penalty - b.penalty);
  return { low: spread([...best].reverse(), [...cheap].reverse()), high: spread(best, cheap) };
}

/** How many answers can be right, given marks and attempts. `best` is the likeliest; null when no number fits. */
export function rightRange(sectionId: string, marks: number, attempted: number, total: number, exam: ExamConfig): { from: number; to: number; best: number } | null {
  const m = markingOf(sectionId, exam);
  const fits = Array.from({ length: attempted + 1 }, (_, right) => right).filter((right) => {
    const { low, high } = marksRange(sectionId, { total, right, wrong: attempted - right }, exam);
    return marks >= low - 0.05 && marks <= high + 0.05;
  });
  if (fits.length === 0) return null;
  const usual = (marks - attempted * m.wrong) / (m.correct - m.wrong);
  const best = fits.reduce((a, b) => (Math.abs(b - usual) < Math.abs(a - usual) ? b : a));
  return { from: fits[0], to: fits.at(-1)!, best };
}

/** True when only the score is known, as on an official scorecard. */
export const marksOnly = (r: Pick<Result, 'sections'>) => r.sections.some((s) => s.basis === 'marks');

/** IBPS and others publish normalised scores; a mock's marks are raw. */
export const isNormalised = (r: Pick<Result, 'sections' | 'kind'>, exam: ExamConfig) => Boolean(exam.scaled) && r.kind === 'real' && marksOnly(r);

/** Null when the score is exact. Otherwise how low and high it could really be. */
export function scoreDoubt(r: Pick<Result, 'sections' | 'pattern'>, exam: ExamConfig): { low: number; high: number } | null {
  const e = withPattern(exam, r.pattern);
  const ranges = countedSections(r, e).map((s) => (s.marks === undefined ? marksRange(s.sectionId, s, e) : { low: s.marks, high: s.marks }));
  const low = ranges.reduce((n, x) => n + x.low, 0);
  const high = ranges.reduce((n, x) => n + x.high, 0);
  return high - low > 0.01 ? { low, high } : null;
}

/* ---------------------------------- Whole test ---------------------------------- */

/** The whole test. Time is known only when every section has it. */
export function overall(r: Pick<Result, 'sections' | 'pattern'>, exam: ExamConfig): Score {
  const e = withPattern(exam, r.pattern);
  const sections = countedSections(r, e);
  const parts = sections.map((s) => scoreOf(s, markingOf(s.sectionId, e)));
  const sum = (f: (s: Score) => number) => parts.reduce((n, s) => n + f(s), 0);
  const total = sum((s) => s.total);
  const right = sum((s) => s.right);
  const skipped = sum((s) => s.skipped);
  const attempted = sum((s) => s.attempted);
  const timed = parts.length > 0 && parts.every((s) => s.minutes !== null);
  // A score typed in for the whole test already has the penalty in it.
  const idle = isWhole(sections, e) && sections.every((s) => s.marks === undefined) ? idlePenalty(skipped, e) : 0;
  return {
    total,
    right,
    wrong: sum((s) => s.wrong),
    skipped,
    attempted,
    score: idle > 0 ? cents(sum((s) => s.score) - idle) : sum((s) => s.score),
    max: sum((s) => s.max),
    lost: { skipped: sum((s) => s.lost.skipped), wrong: sum((s) => s.lost.wrong), penalty: sum((s) => s.lost.penalty), idle },
    accuracy: attempted ? right / attempted : 0,
    attemptRate: total ? attempted / total : 0,
    minutes: timed ? sum((s) => s.minutes ?? 0) : null,
  };
}

/** The percentile that went with these marks, by straight lines between known points. Null below the lowest. */
export function percentileFor(marks: number, points: readonly (readonly [percentile: number, marks: number])[]): number | null {
  if (points.length === 0 || marks < points[0][1]) return null;
  const next = points.findIndex(([, m]) => m > marks);
  if (next < 0) return points.at(-1)![0];
  const [[p0, m0], [p1, m1]] = [points[next - 1], points[next]];
  return Math.round((p0 + ((p1 - p0) * (marks - m0)) / (m1 - m0)) * 10) / 10;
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
  if (sectionId === OVERALL) return mainSections(exam).reduce((n, s) => n + s.durationMinutes, 0);
  return exam.sections.find((s) => s.id === sectionId)?.durationMinutes ?? 0;
}

export function sectionMarks(s: Pick<ExamConfig['sections'][number], 'questionCount' | 'marking'>): number {
  return cents(s.questionCount * s.marking.correct);
}

export function fullMarks(exam: ExamConfig): number {
  return mainSections(exam).reduce((n, s) => n + sectionMarks(s), 0);
}

export function sectionLabel(sectionId: string, exam: ExamConfig): { name: string; shortName: string } {
  return exam.sections.find((s) => s.id === sectionId) ?? { name: 'Whole test', shortName: 'Whole test' };
}
