import { fromMarks } from './score';
import { OVERALL, type ExamConfig, type Result, type SectionResult } from './types';

/** Form values are kept as typed text, so half-finished input is never lost or "corrected". */
export interface SectionDraft {
  total: string;
  right: string;
  wrong: string;
  marks: string;
  attempted: string;
  minutes: string;
}
export interface TopicDraft {
  right: string;
  wrong: string;
  skipped: string;
}
export interface Draft {
  kind: 'mock' | 'real';
  platform: string;
  name: string;
  date: string;
  /** Section-wise numbers, or only totals for the whole test. */
  scope: 'sections' | 'overall';
  /** Which pair of numbers the student has. */
  method: 'counts' | 'marks';
  sections: Record<string, SectionDraft>;
  topics: Record<string, TopicDraft>;
  rank: string;
  takers: string;
  percentile: string;
  guessed: string;
  guessedRight: string;
}

export const emptyTopic: TopicDraft = { right: '', wrong: '', skipped: '' };

/** Today in the student's own time zone, YYYY-MM-DD. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function emptyDraft(exam: ExamConfig): Draft {
  const blank = (total: number): SectionDraft => ({ total: String(total), right: '', wrong: '', marks: '', attempted: '', minutes: '' });
  const all = exam.sections.reduce((n, s) => n + s.questionCount, 0);
  return {
    kind: 'mock',
    platform: '',
    name: '',
    date: today(),
    scope: 'sections',
    method: 'counts',
    sections: { ...Object.fromEntries(exam.sections.map((s) => [s.id, blank(s.questionCount)])), [OVERALL]: blank(all) },
    topics: {},
    rank: '',
    takers: '',
    percentile: '',
    guessed: '',
    guessedRight: '',
  };
}

/** Fills the form from a saved result, for editing. */
export function draftFrom(r: Result, exam: ExamConfig): Draft {
  const d = emptyDraft(exam);
  const str = (n: number | null) => (n === null ? '' : String(n));
  for (const s of r.sections) {
    d.sections[s.sectionId] = {
      total: str(s.total),
      right: str(s.right),
      wrong: str(s.wrong),
      marks: '',
      attempted: '',
      minutes: str(s.minutes),
    };
    for (const t of s.topics) d.topics[t.topicId] = { right: str(t.right), wrong: str(t.wrong), skipped: str(t.skipped) };
  }
  return {
    ...d,
    kind: r.kind,
    platform: r.platform,
    name: r.name,
    date: r.date,
    scope: r.sections.some((s) => s.sectionId === OVERALL) ? 'overall' : 'sections',
    rank: str(r.rank),
    takers: str(r.takers),
    percentile: str(r.percentile),
    guessed: str(r.guesses?.total ?? null),
    guessedRight: str(r.guesses?.right ?? null),
  };
}

/** Keys are field paths such as "reasoning.right", "topics.reasoning" or "date". */
export type Errors = Record<string, string>;

/** null for blank, NaN for text that isn't a number. */
function num(text: string): number | null {
  const t = text.trim().replace(',', '.').replace('−', '-');
  return t === '' ? null : /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/** Checks the form and turns it into section results. Problems are listed by field. */
export function readDraft(
  d: Draft,
  exam: ExamConfig,
  now = today(),
): { errors: Errors; sections: SectionResult[]; fields: Omit<Result, 'id' | 'createdAt' | 'sections'> } {
  const errors: Errors = {};
  const count = (path: string, text: string): number | null => {
    const n = num(text);
    if (n === null) return null;
    if (!Number.isInteger(n) || n < 0) {
      errors[path] = 'Use a whole number';
      return null;
    }
    return n;
  };

  const ids = d.scope === 'overall' ? [OVERALL] : exam.sections.map((s) => s.id);
  const sections: SectionResult[] = [];

  for (const id of ids) {
    const s = d.sections[id];
    const typed = d.method === 'counts' ? [s.right, s.wrong] : [s.marks, s.attempted];
    const topicConfig = exam.sections.find((x) => x.id === id)?.topics ?? [];
    const hasTopics = topicConfig.some((t) => Object.values(d.topics[t.id] ?? {}).some((v) => v.trim()));
    // A blank section was simply not part of this test.
    if (![...typed, s.minutes].some((v) => v.trim()) && !hasTopics) continue;

    const total = count(`${id}.total`, s.total);
    if (total === 0 || (total === null && !errors[`${id}.total`])) errors[`${id}.total`] = 'How many questions?';

    let right: number | null = null;
    let wrong: number | null = null;
    if (d.method === 'counts') {
      right = count(`${id}.right`, s.right);
      wrong = count(`${id}.wrong`, s.wrong);
      if (right === null && !errors[`${id}.right`]) errors[`${id}.right`] = 'Needed. Use 0 if none';
      if (wrong === null && !errors[`${id}.wrong`]) errors[`${id}.wrong`] = 'Needed. Use 0 if none';
    } else {
      const marks = num(s.marks);
      const attempted = count(`${id}.attempted`, s.attempted);
      if (marks === null || Number.isNaN(marks)) errors[`${id}.marks`] = marks === null ? 'Needed' : 'Use a number';
      if (attempted === null && !errors[`${id}.attempted`]) errors[`${id}.attempted`] = 'Needed';
      if (marks !== null && !Number.isNaN(marks) && attempted !== null) {
        const found = fromMarks(marks, attempted, exam.marking);
        if (found) ({ right, wrong } = found);
        else errors[`${id}.marks`] = `${s.marks} marks isn't possible from ${attempted} attempted. Check both numbers`;
      }
    }
    if (total !== null && right !== null && wrong !== null && right + wrong > total) {
      errors[`${id}.${d.method === 'counts' ? 'wrong' : 'attempted'}`] = `That's ${right + wrong} attempted out of ${total}`;
    }

    const minutes = num(s.minutes);
    if (minutes !== null && !(minutes > 0 && minutes <= 600)) errors[`${id}.minutes`] = 'Minutes, such as 14';

    const topics = topicConfig.flatMap((t) => {
      const v = d.topics[t.id];
      if (!v) return [];
      const read = (k: keyof TopicDraft) => count(`topic.${t.id}.${k}`, v[k]) ?? 0;
      const row = { topicId: t.id, right: read('right'), wrong: read('wrong'), skipped: read('skipped') };
      return row.right + row.wrong + row.skipped > 0 ? [row] : [];
    });
    if (total !== null && right !== null && wrong !== null) {
      const have = { right, wrong, skipped: total - right - wrong };
      for (const k of ['right', 'wrong', 'skipped'] as const) {
        const placed = topics.reduce((n, t) => n + t[k], 0);
        if (have.skipped >= 0 && placed > have[k]) errors[`topics.${id}`] ??= `Topics add up to ${placed} ${k}, but this section has ${have[k]}`;
      }
      sections.push({ sectionId: id, total, right, wrong, minutes: minutes !== null && minutes > 0 ? minutes : null, topics });
    }
  }
  if (sections.length === 0 && Object.keys(errors).length === 0) {
    errors.sections = d.scope === 'overall' ? 'Enter your numbers to see a report' : 'Fill in at least one section to see a report';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) errors.date = 'Pick the day of the test';
  else if (d.date > now) errors.date = "This day hasn't happened yet";

  const rank = count('rank', d.rank);
  const takers = count('takers', d.takers);
  if (rank === 0) errors.rank = 'Rank starts at 1';
  if (rank !== null && takers !== null && rank > takers) errors.rank = "Rank can't be more than the number of test takers";
  const percentile = num(d.percentile);
  if (percentile !== null && !(percentile >= 0 && percentile <= 100)) errors.percentile = 'Between 0 and 100';

  const guessed = count('guessed', d.guessed);
  const guessedRight = count('guessedRight', d.guessedRight);
  const sum = (k: 'right' | 'wrong') => sections.reduce((n, s) => n + s[k], 0);
  if (guessed !== null && guessedRight === null && !errors.guessedRight) errors.guessedRight = 'How many of them were right?';
  if (guessed === null && guessedRight !== null && !errors.guessed) errors.guessed = 'How many did you guess?';
  // Only compare guesses with the sections once those are right themselves.
  if (guessed !== null && guessedRight !== null && Object.keys(errors).length === 0) {
    if (guessedRight > guessed) errors.guessedRight = `You guessed only ${guessed}`;
    else if (guessedRight > sum('right') || guessed - guessedRight > sum('wrong')) errors.guessed = "Doesn't fit your right and wrong answers above";
  }

  const fallback = d.kind === 'real' ? 'Real exam' : d.platform.trim() ? `${d.platform.trim()} mock` : 'Mock test';
  return {
    errors,
    sections,
    fields: {
      examId: exam.id,
      kind: d.kind,
      platform: d.kind === 'real' ? '' : d.platform.trim(),
      name: d.name.trim() || fallback,
      date: d.date,
      rank,
      takers,
      percentile,
      guesses: guessed ? { total: guessed, right: guessedRight ?? 0 } : null,
    },
  };
}
