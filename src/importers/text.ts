import { fullMarks, mainSections, oneMarking, sectionMarks } from '../engine/score';
import { OVERALL, type ExamConfig, type SectionConfig } from '../engine/types';
import { sectionNamed } from './sheet';
import { fail, type Imported, type ImportResult } from './types';

/**
 * Reads the text of a result page, copied from any platform. Pages differ, so
 * this looks for familiar labels next to a number and then checks that the
 * numbers agree with each other before trusting them.
 */
const LABELS = {
  right: /(?<![a-z])(?:correct|right)(?: answers?| questions?)?(?![a-z])/gi,
  wrong: /(?<![a-z])(?:in-?correct|wrong)(?: answers?| questions?)?(?![a-z])/gi,
  skipped: /(?<![a-z])(?:skipped|un-?attempted|not attempted|un-?answered|left)(?: questions?)?(?![a-z])/gi,
  unseen: /(?<![a-z])(?:unseen|not visited|not seen)(?![a-z])/gi,
  attempted: /(?<!not )(?<![a-z-])attempted(?: questions?)?(?![a-z])/gi,
} as const;
type Key = keyof typeof LABELS;

interface Found {
  value: number;
  of: number | null;
}

const NUMBER = /(\d{1,3})(?:\s*(?:\/|out of|of)\s*(\d{1,3}))?(?![\d.,]*\d|\s*%)/;

/** The number nearest a label, on the given side, with nothing but a little space or punctuation between. */
function near(text: string, label: RegExp, side: 'after' | 'before'): Found | null {
  for (const m of text.matchAll(label)) {
    const found =
      side === 'after'
        ? new RegExp(`^[\\s:()=\\-–|]{0,8}${NUMBER.source}`).exec(text.slice(m.index + m[0].length))
        : new RegExp(`(?<![\\d.])${NUMBER.source}[\\s:()=\\-–|]{0,8}$`).exec(text.slice(0, m.index));
    if (found) return { value: Number(found[1]), of: found[2] ? Number(found[2]) : null };
  }
  return null;
}

function minutesIn(text: string): number | undefined {
  const label = /(?:utili[sz]ed time|time (?:taken|spent|used|utili[sz]ed)|total time (?:taken|spent))/i.exec(text);
  if (!label) return undefined;
  const rest = text.slice(label.index + label[0].length, label.index + label[0].length + 40);
  const words = /^[\s:\-–|]*(?:(\d{1,2})\s*h(?:ours?|rs?)?\.?\s*)?(?:(\d{1,3})\s*m(?:in(?:ute)?s?)?\.?\s*)?(?:(\d{1,2})\s*s(?:ec(?:ond)?s?)?)?/i.exec(rest);
  const clock = /^[\s:\-–|]*(?:(\d{1,2}):)?(\d{1,3}):(\d{2})/.exec(rest);
  const [h, m, s] = (clock ?? words ?? []).slice(1).map((x) => Number(x ?? 0));
  const total = (h || 0) * 60 + (m || 0) + (s || 0) / 60;
  return total > 0 ? Math.round(total) : undefined;
}

/** The score out of a known maximum, such as "Your Score 84.25 / 200". A different maximum means it's some other number. */
function scoreIn(text: string, max: number): number | undefined {
  for (const m of text.matchAll(/(?<![a-z])(?:score|marks)(?: obtained| scored)?[\s:()=\-–|]{0,8}([-−]?\d{1,3}(?:\.\d+)?)\s*(?:\/|out of|of)\s*(\d{1,3})(?![\d.])/gi)) {
    if (Number(m[2]) === max) return Number(m[1].replace('−', '-'));
  }
  return undefined;
}

/** Right, wrong and the rest from labels near numbers. Pages put numbers after or before their labels, so both are tried. */
function readCounts(text: string) {
  const read = (side: 'after' | 'before') => {
    const get = (k: Key) => near(text, LABELS[k], side);
    const right = get('right');
    let wrong = get('wrong');
    const attempted = get('attempted');
    const skipped = get('skipped');
    const unseen = get('unseen');
    if (right && !wrong && attempted) wrong = { value: attempted.value - right.value, of: null };
    if (!right || !wrong || wrong.value < 0) return null;
    const known = [right, wrong, attempted, skipped].find((x) => x?.of)?.of ?? null;
    const added = right.value + wrong.value + (skipped?.value ?? 0) + (unseen?.value ?? 0);
    const total = known ?? (skipped ? added : null);
    // Two independent checks; passing either means the labels were read correctly.
    const agrees =
      (attempted !== null && attempted.value === right.value + wrong.value) ||
      (known !== null && skipped !== null && (added === known || right.value + wrong.value + skipped.value === known));
    return { right: right.value, wrong: wrong.value, total, agrees };
  };
  const options = [read('after'), read('before')].filter((x) => x !== null);
  return options.find((x) => x.agrees) ?? options[0];
}

type Part = Imported['sections'][string];
export const COLUMNS: [keyof Part | 'skipped' | 'attempted', RegExp][] = [
  ['right', /^(no\.? of )?(correct|right)( answers?| questions?)?$/i],
  ['wrong', /^(no\.? of )?(in-?correct|wrong)( answers?| questions?)?$/i],
  ['skipped', /^(skipped|un-?attempted|not attempted|un-?answered|left)( questions?)?$/i],
  ['attempted', /^attempted( questions?)?$/i],
  ['marks', /^(your |total )?(score|marks)( obtained| scored)?$/i],
  ['percentile', /^(sectional )?percentile$/i],
  ['minutes', /^(your )?time( taken| spent| used)?( \(?min(ute)?s?\)?)?$/i],
  ['total', /^((total|no\.? of|number of) )?questions?$/i],
];

/** The heading of the column with section names. */
export const isHead = (cell: string) => /^(sections?|subjects?|section name|tests?)$/i.test(cell);

/** Reads a table with a row for each section, whether cells are separated by tabs or were copied one to a line. */
function readTable(text: string, exam: ExamConfig): Map<SectionConfig, Partial<Record<(typeof COLUMNS)[number][0], string>>> {
  const out: ReturnType<typeof readTable> = new Map();
  const lines = text.split('\n').map((l) => l.split(/\t|\||\s{2,}/).map((c) => c.trim()));
  const flat = lines.flat().filter(Boolean);
  const row = lines.findIndex((l) => l.length > 2 && isHead(l[0]));
  const at = flat.findIndex((c, i) => isHead(c) && COLUMNS.some(([, re]) => re.test(flat[i + 1] ?? '')));
  if (row < 0 && at < 0) return out;
  const first = flat.findIndex((c, i) => i > at && sectionNamed(c, exam));
  const head = row >= 0 ? lines[row] : flat.slice(at, first);
  const rows = row >= 0 ? lines.slice(row + 1) : flat.flatMap((c, i) => (i >= first && sectionNamed(c, exam) ? [flat.slice(i, i + head.length)] : []));
  for (const cells of rows) {
    const section = sectionNamed(cells[0], exam);
    if (!section || out.has(section)) continue;
    out.set(section, Object.fromEntries(COLUMNS.flatMap(([key, re]) => (head.findIndex((h) => re.test(h)) > 0 ? [[key, cells[head.findIndex((h) => re.test(h))] ?? '']] : []))));
  }
  return out;
}

/** Each section's numbers, from a table or from a block of labels under each section's name. */
function readSections(text: string, exam: ExamConfig): Record<string, Part> {
  const found: Record<string, Part> = {};
  const whole = (s = '') => (/^\d{1,3}(?=\s*(?:\/|of|out|$))/.test(s) ? parseInt(s, 10) : undefined);
  for (const [section, c] of readTable(text, exam)) {
    const right = whole(c.right);
    const attempted = whole(c.attempted);
    const wrong = whole(c.wrong) ?? (right !== undefined && attempted !== undefined ? attempted - right : undefined);
    if (right === undefined || wrong === undefined || wrong < 0) continue;
    const skipped = whole(c.skipped);
    const total = whole(c.total) ?? (skipped === undefined ? section.questionCount : right + wrong + skipped);
    const score = /^[-−]?\d+(\.\d+)?/.exec(c.marks ?? '')?.[0].replace('−', '-');
    found[section.id] = { total, right, wrong, ...(score !== undefined && !oneMarking(exam) && { marks: Number(score) }), ...(Number(c.percentile) >= 0 && c.percentile && { percentile: Number(c.percentile) }), minutes: minutesIn(`time taken ${/^\d+(\.\d+)?$/.test(c.minutes ?? '') ? `${c.minutes} min` : c.minutes}`) };
  }
  if (Object.keys(found).length > 0) return found;

  const lines = text.split('\n');
  const named = lines.map((l) => sectionNamed(l, exam));
  // Names one after another are a row of tabs, not headings: the numbers below could be anyone's.
  const starts = named.flatMap((section, i) => (section && !named[i - 1] && !named[i + 1] ? [{ i, section }] : []));
  starts.forEach(({ i, section }, n) => {
    const block = lines.slice(i + 1, starts[n + 1]?.i).join('\n');
    const best = readCounts(block);
    // More answers than the section has questions: these are the whole test's numbers.
    if (!best || section.id in found || Math.max(best.total ?? 0, best.right + best.wrong) > 1.5 * section.questionCount) return;
    const marks = oneMarking(exam) ? undefined : scoreIn(block, sectionMarks(section));
    found[section.id] = { total: best.total ?? section.questionCount, right: best.right, wrong: best.wrong, ...(marks !== undefined && { marks }), minutes: minutesIn(block) };
  });
  return found;
}

/** The percentile in a table's row for the whole test. */
function overallPercentile(text: string): string | undefined {
  const lines = text.split('\n').map((l) => l.split(/\t|\||\s{2,}/).map((c) => c.trim()));
  const at = lines.map((l) => l.findIndex((c) => /^(sectional )?percentile$/i.test(c))).find((i) => i > 0) ?? -1;
  return /^\d{1,3}(\.\d+)?/.exec(lines.find((l) => /^(overall|total|whole test)$/i.test(l[0]))?.[at] ?? '')?.[0];
}

export function readResultText(input: string, exam: ExamConfig): ImportResult {
  const questions = mainSections(exam).reduce((n, s) => n + s.questionCount, 0);
  const text = input.replace(/\u00a0/g, ' ').replace(/\r/g, '').slice(0, 20_000);
  if (!text.trim()) return fail('Paste the text of your result page first');

  const notes: string[] = [];
  const parts = exam.guided ? readSections(text, exam) : {};
  const names = exam.sections.filter((s) => s.id in parts).map((s) => s.shortName);
  let sections: Imported['sections'] = parts;
  if (names.length === 0) {
    const best = readCounts(text);
    if (!best) return fail("Couldn't find your right and wrong answers in this text. Make sure it includes those words, or type the numbers in below");
    const total = best.total && best.total >= best.right + best.wrong ? best.total : questions;
    if (!best.agrees) notes.push("The numbers on this page don't confirm each other, so check right and wrong carefully");
    if (exam.guided && best.total && best.total !== questions) notes.push(`This shows ${best.total} questions, but the whole test has ${questions}. If it is one section, enter it under that section instead`);
    if (!best.total) notes.push(`The number of questions was not found, so it is set to ${questions}`);
    const marks = oneMarking(exam) ? undefined : scoreIn(text, fullMarks(exam));
    sections = { [OVERALL]: { total, right: best.right, wrong: best.wrong, ...(marks !== undefined && { marks }), minutes: minutesIn(text) } };
  } else if (names.length < exam.sections.length) notes.push(`Only ${names.join(' and ')} could be read. Add the other sections below`);

  const rank = /rank[^\d]{0,30}(\d[\d,]*)(?:\s*(?:\/|out of|of)\s*(\d[\d,]*))?/i.exec(text);
  const takers = rank?.[2] ?? /out of\s+(\d[\d,]*)\s+(?:test[- ]?takers|students|candidates)/i.exec(text)?.[1];
  // In a table, the number after the heading "Percentile" belongs to the first section.
  const tabled = Object.values(parts).some((p) => p.percentile !== undefined);
  const percentile = tabled ? overallPercentile(text) : /(\d{1,3}(?:\.\d+)?)\s*(?:%\s*ile|percentile)/i.exec(text)?.[1] ?? /percentile[^\d]{0,12}(\d{1,3}(?:\.\d+)?)/i.exec(text)?.[1];
  const int = (s: string | undefined) => (s ? Number(s.replace(/,/g, '')) : undefined);
  const pct = percentile !== undefined && Number(percentile) <= 100 ? Number(percentile) : undefined;

  return {
    ok: true,
    data: {
      sections,
      rank: int(rank?.[1]),
      takers: int(takers),
      percentile: pct,
      notes,
    },
  };
}
