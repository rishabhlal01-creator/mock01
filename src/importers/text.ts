import { fullMarks, minutesAllowed, oneMarking, sectionMarks } from '../engine/score';
import { OVERALL, type ExamConfig } from '../engine/types';
import { fail, type ImportResult } from './types';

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

/** Reads one part of the test: a section, or OVERALL for the whole of it. */
export function readResultText(input: string, exam: ExamConfig, sectionId: string = OVERALL): ImportResult {
  const section = exam.sections.find((s) => s.id === sectionId);
  const questions = section?.questionCount ?? exam.sections.reduce((n, s) => n + s.questionCount, 0);
  const text = input.replace(/ /g, ' ').slice(0, 20_000);
  if (!text.trim()) return fail('Paste the text of your result page first');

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
  const best = options.find((x) => x.agrees) ?? options[0];
  if (!best) return fail("Couldn't find your right and wrong answers in this text. Make sure it includes those words, or type the numbers in below");

  const total = best.total && best.total >= best.right + best.wrong ? best.total : questions;
  if (section && total >= questions * 2) return fail(`This has ${total} questions, so it looks like the whole test. Copy only the ${section.shortName} part, or choose "Whole test" above`);
  const notes: string[] = [];
  if (!best.agrees) notes.push("The numbers on this page don't confirm each other, so check right and wrong carefully");
  if (!best.total) notes.push(`The number of questions was not found, so it is set to ${questions}`);

  const rank = /rank[^\d]{0,30}(\d[\d,]*)(?:\s*(?:\/|out of|of)\s*(\d[\d,]*))?/i.exec(text);
  const takers = rank?.[2] ?? /out of\s+(\d[\d,]*)\s+(?:test[- ]?takers|students|candidates)/i.exec(text)?.[1];
  const percentile = /(\d{1,3}(?:\.\d+)?)\s*(?:%\s*ile|percentile)/i.exec(text)?.[1] ?? /percentile[^\d]{0,12}(\d{1,3}(?:\.\d+)?)/i.exec(text)?.[1];
  const int = (s: string | undefined) => (s ? Number(s.replace(/,/g, '')) : undefined);
  const pct = percentile !== undefined && Number(percentile) <= 100 ? Number(percentile) : undefined;

  const minutes = minutesIn(text);
  // A page's total time says nothing about one section.
  const time = minutes && minutes <= minutesAllowed(sectionId, exam) * 1.5 ? minutes : undefined;
  const marks = oneMarking(exam) ? undefined : scoreIn(text, section ? sectionMarks(section) : fullMarks(exam));
  const part = { total, right: best.right, wrong: best.wrong, ...(marks !== undefined && { marks }), minutes: section ? time : minutes };
  if (section) return { ok: true, data: { sections: { [sectionId]: part }, notes } };

  return {
    ok: true,
    data: {
      sections: { [OVERALL]: part },
      rank: int(rank?.[1]),
      takers: int(takers),
      percentile: pct,
      notes,
    },
  };
}
