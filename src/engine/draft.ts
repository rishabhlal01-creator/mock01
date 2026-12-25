import { fromMarks, idlePenalty, mainSections, markingOf, marksOnly, marksRange, oneMarking, rightRange, sectionMarks, withPattern } from './score';
import { OVERALL, type ExamConfig, type Result, type SectionResult } from './types';

/** Form values are kept as typed text, so half-finished input is never lost or "corrected". */
export interface SectionDraft {
  total: string;
  right: string;
  wrong: string;
  marks: string;
  percentile: string;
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
  /** Which version of the paper; blank for exams with only one. */
  pattern: string;
  platform: string;
  name: string;
  date: string;
  /** Section-wise numbers, or only totals for the whole test. */
  scope: 'sections' | 'overall';
  /** Which numbers the student has. "only" is a scorecard with nothing but marks. */
  method: 'counts' | 'marks' | 'only';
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

/** A blank form for the exam, in one version of its paper. */
export function emptyDraft(base: ExamConfig, pattern = base.pattern?.id ?? ''): Draft {
  const exam = withPattern(base, pattern);
  const blank = (total: number): SectionDraft => ({ total: String(total), right: '', wrong: '', marks: '', percentile: '', attempted: '', minutes: '' });
  const all = mainSections(exam).reduce((n, s) => n + s.questionCount, 0);
  return {
    kind: 'mock',
    pattern,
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
  const d = emptyDraft(exam, r.pattern);
  const str = (n: number | null) => (n === null ? '' : String(n));
  for (const s of r.sections) {
    d.sections[s.sectionId] = {
      total: str(s.total),
      right: str(s.right),
      wrong: str(s.wrong),
      marks: str(s.marks ?? null),
      percentile: str(s.percentile ?? null),
      attempted: s.basis === 'attempts' ? str(s.right + s.wrong) : '',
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
    method: marksOnly(r) ? 'only' : r.sections.some((s) => s.basis === 'attempts') ? 'marks' : 'counts',
    scope: r.sections.some((s) => s.sectionId === OVERALL) ? 'overall' : 'sections',
    rank: str(r.rank),
    takers: str(r.takers),
    percentile: str(r.percentile),
    guessed: str(r.guesses?.total ?? null),
    guessedRight: str(r.guesses?.right ?? null),
  };
}

/** Moves the form to another version of the paper. Question counts the student changed are left alone. */
export function changePattern(d: Draft, pattern: string, exam: ExamConfig): Draft {
  const [from, to] = [emptyDraft(exam, d.pattern), emptyDraft(exam, pattern)];
  const sections = Object.fromEntries(
    Object.entries(d.sections).map(([id, s]) => [id, s.total === from.sections[id]?.total ? { ...s, total: to.sections[id].total } : s]),
  );
  return { ...d, pattern, sections };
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
  base: ExamConfig,
  now = today(),
): { errors: Errors; sections: SectionResult[]; fields: Omit<Result, 'id' | 'createdAt' | 'sections'> } {
  const exam = withPattern(base, d.pattern);
  const one = oneMarking(exam);
  const method = !exam.guided && d.method === 'only' ? 'counts' : d.method;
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
    const typed = method === 'counts' ? [s.right, s.wrong, one ? '' : s.marks] : method === 'marks' ? [s.marks, s.attempted] : [s.marks];
    const topicConfig = exam.sections.find((x) => x.id === id)?.topics ?? [];
    const hasTopics = topicConfig.some((t) => Object.values(d.topics[t.id] ?? {}).some((v) => v.trim()));
    // A blank section was simply not part of this test.
    if (![...typed, s.minutes].some((v) => v.trim()) && !hasTopics) continue;

    const percentile = num(s.percentile ?? '');
    if (percentile !== null && !(percentile >= 0 && percentile <= 100)) errors[`${id}.percentile`] = 'Between 0 and 100';
    const extra = percentile !== null && percentile >= 0 && percentile <= 100 ? { percentile } : {};

    if (method === 'only') {
      const marks = num(s.marks);
      const minutes = num(s.minutes);
      const parts = id === OVERALL ? mainSections(exam) : exam.sections.filter((x) => x.id === id);
      const questions = parts.reduce((n, x) => n + x.questionCount, 0);
      const max = parts.reduce((n, x) => n + sectionMarks(x), 0);
      if (marks === null || Number.isNaN(marks)) errors[`${id}.marks`] = marks === null ? 'Needed' : 'Use a number';
      else if (marks > max || marks < -max / 4) errors[`${id}.marks`] = `This section has ${max} marks`;
      else sections.push({ sectionId: id, ...extra, basis: 'marks', total: questions, right: 0, wrong: 0, marks, minutes: minutes && minutes > 0 && minutes <= 600 ? minutes : null, topics: [] });
      continue;
    }

    const total = count(`${id}.total`, s.total);
    if (total === 0 || (total === null && !errors[`${id}.total`])) errors[`${id}.total`] = 'How many questions?';

    let right: number | null = null;
    let wrong: number | null = null;
    let guessed = false;
    if (method === 'counts') {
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
        const range = one || total === null || attempted > total ? null : rightRange(id, marks, attempted, total, exam);
        // A total already has the penalty for leaving too many taken off.
        const idle = id === OVERALL && total !== null ? idlePenalty(total - attempted, exam) : 0;
        const found = one ? fromMarks(marks + idle, attempted, markingOf(id, exam)) : range && { right: range.best, wrong: attempted - range.best };
        guessed = Boolean(range && range.from < range.to);
        if (found) ({ right, wrong } = found);
        else errors[`${id}.marks`] = `${s.marks} marks isn't possible from ${attempted} attempted. Check both numbers`;
      }
    }
    if (total !== null && right !== null && wrong !== null && right + wrong > total) {
      errors[`${id}.${method === 'counts' ? 'wrong' : 'attempted'}`] = `That's ${right + wrong} attempted out of ${total}`;
    }

    // Where questions carry different marks, the real score is worth asking for, and can be checked.
    const scored = one ? null : num(s.marks);
    if (Number.isNaN(scored)) errors[`${id}.marks`] = 'Use a number';
    else if (scored !== null && total !== null && right !== null && wrong !== null && right + wrong <= total) {
      const { low, high } = marksRange(id, { total, right, wrong }, exam);
      const text = (n: number) => String(Math.round(n * 100) / 100).replace('-', '−');
      if (scored < low - 0.05 || scored > high + 0.05) {
        errors[`${id}.marks`] = `${right} right and ${wrong} wrong give ${low === high ? text(low) : `${text(low)} to ${text(high)}`} marks`;
      }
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
      sections.push({ sectionId: id, ...extra, ...(guessed && { basis: 'attempts' as const }), total, right, wrong, ...(scored !== null && !Number.isNaN(scored) && { marks: scored }), minutes: minutes !== null && minutes > 0 ? minutes : null, topics });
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

  const guesses = count('guessed', d.guessed);
  const guessedRight = count('guessedRight', d.guessedRight);
  const sum = (k: 'right' | 'wrong') => sections.reduce((n, s) => n + s[k], 0);
  if (guesses !== null && guessedRight === null && !errors.guessedRight) errors.guessedRight = 'How many of them were right?';
  if (guesses === null && guessedRight !== null && !errors.guessed) errors.guessed = 'How many did you guess?';
  // Only compare guesses with the sections once those are right themselves.
  if (guesses !== null && guessedRight !== null && Object.keys(errors).length === 0) {
    if (guessedRight > guesses) errors.guessedRight = `You guessed only ${guesses}`;
    else if (guessedRight > sum('right') || guesses - guessedRight > sum('wrong')) errors.guessed = "Doesn't fit your right and wrong answers above";
  }

  const fallback = d.kind === 'real' ? 'Real exam' : d.platform.trim() ? `${d.platform.trim()} mock` : 'Mock test';
  return {
    errors,
    sections,
    fields: {
      examId: exam.id,
      ...(d.pattern && { pattern: d.pattern }),
      kind: d.kind,
      platform: d.kind === 'real' ? '' : d.platform.trim(),
      name: d.name.trim() || fallback,
      date: d.date,
      rank,
      takers,
      percentile,
      guesses: guesses ? { total: guesses, right: guessedRight ?? 0 } : null,
    },
  };
}
