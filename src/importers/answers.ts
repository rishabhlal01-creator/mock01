import type { ExamConfig, SectionConfig } from '../engine/types';

export type Answers = { ok: true; list: (string | null)[]; first: number } | { ok: false; error: string };

const bad = (error: string): Answers => ({ ok: false, error });
const asLetter = (c: string) => (/[1-5]/.test(c) ? 'ABCDE'[Number(c) - 1] : c);

/**
 * Reads a list of answers in the forms people actually have:
 * "ABCD-A", "A B C", "1. A 2. C", "1-A", "26) b", or 1–4 instead of letters.
 * A dash, or a numbered question with nothing after it, means skipped.
 * With `typed`, a numbered question may also have a number as its answer: "5. 42".
 */
export function readAnswers(input: string, typed = false): Answers {
  const text = input
    .toUpperCase()
    .replace(/\b(NOT ATTEMPTED|UNATTEMPTED|NOT ANSWERED|SKIPPED|SKIP|BLANK|LEFT|N\/?A)\b/g, ' - ')
    .replace(/\b(QUESTIONS?|QNO|QUES|Q|NO|ANSWERS?|ANS|OPTIONS?|OPT|KEY)\b\.?/g, ' ')
    .replace(/Q(?=\d)/g, ' ')
    .replace(/[–—−_*]/g, '-')
    .trim();
  if (!text) return bad('Nothing here yet');
  if (/[F-Z]/.test(text)) return bad(`Only options A to E are expected, but this has "${/[A-Z]*[F-Z][A-Z]*/.exec(text)![0].slice(0, 12)}"`);

  const letters = /[A-E]/.test(text);
  const numbers = text.match(/\d+/g) ?? [];

  if (typed && letters && /\d\s*[.):=]/.test(text)) {
    // The answer can't be followed by a dot or bracket: that would be the next question's number.
    const rows = [...text.matchAll(/(?<![\d.])(\d{1,3})\s*[.):=]\s*(?:\(?([A-E])\b\)?|(-?\d+(?:\.\d+)?)(?![\d.]*\s*[.):=]|\d))?/g)];
    return numbered(rows.map((m) => [Number(m[1]), m[2] ?? (m[3] === undefined ? null : String(Number(m[3])))]));
  }
  if (letters && numbers.length > 0) return numbered([...text.matchAll(/(\d{1,3})[\s.):=-]*(?:\(?([A-E])\b\)?)?/g)].map((m) => [Number(m[1]), m[2] ?? null]));
  if (letters) return { ok: true, first: 1, list: (text.match(/[A-E-]/g) ?? []).map((c) => (c === '-' ? null : c)) };

  // Digits only: "1 3 2 4 3 1" may be question–option pairs, or simply options.
  const pairs = [...text.matchAll(/(\d{1,3})[\s.):=]+([1-5]|-)(?=\s|$|,)/g)];
  const start = Number(numbers[0]);
  if (pairs.length >= 3 && pairs.every((m, i) => Number(m[1]) === start + i)) return numbered(pairs.map((m) => [Number(m[1]), m[2] === '-' ? null : asLetter(m[2])]));
  const digits = text.replace(/[\s,;|]/g, '');
  if (/^[1-5-]+$/.test(digits)) return { ok: true, first: 1, list: [...digits].map((c) => (c === '-' ? null : asLetter(c))) };
  return bad('Use letters, such as "1. A  2. C" or "ACBD-B"');
}

function numbered(rows: [number, string | null][]): Answers {
  const first = rows[0][0];
  const list: (string | null)[] = [];
  let last = first - 1;
  for (const [n, answer] of rows) {
    if (n <= last) return bad(`Question ${n} comes after ${last}. Check the numbering`);
    if (n - first >= 200) return bad(`Question number ${n} looks too high`);
    while (++last < n) list.push(null);
    list.push(answer);
  }
  return { ok: true, list, first };
}

export interface Marked {
  /** Question number as the student sees it. */
  number: number;
  sectionId: string;
  outcome: 'right' | 'wrong' | 'skipped';
  given: string | null;
  key: string;
}

export const hasTyped = (s: SectionConfig) => Boolean(s.groups?.some((g) => g.penalty === 0));

/**
 * The real score where typed answers carry no penalty: the key shows which
 * questions had options. Undefined when it can't tell them apart.
 */
export function marksFromKey(list: Pick<Marked, 'outcome' | 'key'>[], section: SectionConfig): number | undefined {
  const isTyped = (x: Pick<Marked, 'key'>) => !/^[A-E]$/.test(x.key);
  if (!hasTyped(section) || !list.some(isTyped) || list.every(isTyped)) return undefined;
  const { marks, penalty = 0 } = section.groups!.find((g) => g.penalty)!;
  return list.reduce((n, x) => n + (x.outcome === 'right' ? marks : x.outcome === 'wrong' && !isTyped(x) ? -penalty : 0), 0);
}

/** Marks a student's answers against the key. `sectionId` is null when they cover the whole test in exam order. */
export function markAnswers(yours: string, key: string, sectionId: string | null, exam: ExamConfig): { ok: true; list: Marked[] } | { ok: false; error: string; field: 'yours' | 'key' } {
  const typed = exam.sections.some(hasTyped);
  const mine = readAnswers(yours, typed);
  if (!mine.ok) return { ...mine, field: 'yours' };
  const right = readAnswers(key, typed);
  if (!right.ok) return { ...right, field: 'key' };
  const sections = exam.sections.filter((s) => sectionId === null || s.id === sectionId);
  const expected = sections.reduce((n, s) => n + s.questionCount, 0);
  if (right.list.length !== expected) return { ok: false, field: 'key', error: `The key has ${right.list.length} answers, but ${expected} are needed` };
  const gap = right.list.indexOf(null);
  if (gap >= 0) return { ok: false, field: 'key', error: `Question ${right.first + gap} has no answer in the key` };
  // Questions left off the end of a numbered list were simply skipped.
  if (mine.list.length > expected || (mine.list.length < expected && !/\d/.test(yours))) {
    return { ok: false, field: 'yours', error: `You have ${mine.list.length} answers, but the key has ${expected}. Use - for a skipped question` };
  }
  const order = sections.flatMap((s) => Array<string>(s.questionCount).fill(s.id));
  return {
    ok: true,
    list: right.list.map((k, i) => {
      const given = mine.list[i] ?? null;
      return { number: right.first + i, sectionId: order[i], key: k!, given, outcome: given === null ? 'skipped' : given === k ? 'right' : 'wrong' };
    }),
  };
}
