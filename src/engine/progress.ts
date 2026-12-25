import { mainSections, markingOf, marksOnly, overall, scoreOf, withPattern, type Score } from './score';
import type { ExamConfig, Result } from './types';

const byDate = (a: Result, b: Result) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

export interface SectionLine {
  sectionId: string;
  name: string;
  points: { date: string; name: string; percent: number }[];
}

/** Each section's score over time, as a share of its marks. */
export function sectionLines(results: Result[], exam: ExamConfig): SectionLine[] {
  const ordered = [...results].sort(byDate);
  return exam.sections.map((sec) => ({
    sectionId: sec.id,
    name: sec.name,
    points: ordered.flatMap((r) =>
      r.sections
        .filter((s) => s.sectionId === sec.id)
        .map((s) => {
          const score = scoreOf(s, markingOf(s.sectionId, withPattern(exam, r.pattern)));
          return { date: r.date, name: r.name, percent: score.score / score.max };
        }),
    ),
  }));
}

export interface PlatformRow {
  name: string;
  tests: number;
  percent: number;
  /** Null when only marks are known. */
  accuracy: number | null;
}

/** Average result on each platform, most used first. */
export function platforms(results: Result[], exam: ExamConfig): PlatformRow[] {
  const groups = new Map<string, { name: string; list: Result[] }>();
  for (const r of results) {
    const name = r.kind === 'real' ? 'Real exam' : r.platform || 'Platform not given';
    const key = name.toLowerCase();
    const g = groups.get(key) ?? { name, list: [] };
    g.list.push(r);
    groups.set(key, g);
  }
  return [...groups.values()]
    .map(({ name, list }) => {
      const mean = (of: Result[], f: (s: Score) => number) => of.reduce((n, r) => n + f(overall(r, exam)), 0) / of.length;
      const counted = list.filter((r) => !marksOnly(r));
      return { name, tests: list.length, percent: mean(list, (s) => s.score / s.max), accuracy: counted.length ? mean(counted, (s) => s.accuracy) : null };
    })
    .sort((a, b) => b.tests - a.tests || b.percent - a.percent);
}

export interface Mover {
  topicId: string;
  name: string;
  before: number;
  now: number;
}

const ENOUGH = 2; // questions needed on each side before a change means anything
const CLEAR = 0.25;

/** Topics whose share of right answers clearly changed between the latest test and the ones before. */
export function movers(results: Result[], exam: ExamConfig): { up: Mover[]; down: Mover[] } {
  const ordered = [...results].sort(byDate);
  const all: Mover[] = [];
  for (const sec of exam.sections) {
    const parts = ordered.flatMap((r) =>
      r.sections.filter((s) => s.sectionId === sec.id && s.topics.length > 0 && s.topics.reduce((n, t) => n + t.right, 0) === s.right),
    );
    if (parts.length < 2) continue;
    for (const topic of sec.topics) {
      const share = (list: typeof parts) => {
        const rows = list.flatMap((s) => s.topics.filter((t) => t.topicId === topic.id));
        const total = rows.reduce((n, t) => n + t.right + t.wrong + t.skipped, 0);
        return total < ENOUGH ? null : rows.reduce((n, t) => n + t.right, 0) / total;
      };
      const before = share(parts.slice(0, -1));
      const now = share(parts.slice(-1));
      if (before !== null && now !== null) all.push({ topicId: topic.id, name: topic.name, before, now });
    }
  }
  const change = (x: Mover) => x.now - x.before;
  return {
    up: all.filter((x) => change(x) >= CLEAR).sort((a, b) => change(b) - change(a)),
    down: all.filter((x) => change(x) <= -CLEAR).sort((a, b) => change(a) - change(b)),
  };
}

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

export interface Comparison {
  columns: string[];
  /** Newest first. `values` follow `columns`; null where a test doesn't tell. `score` is missing for marks-only results. */
  rows: { result: Result; values: (number | null)[]; score: Score | null }[];
  average: (number | null)[];
}

/** Score, accuracy, attempts and every section of each test, as shares of 1. */
export function compare(results: Result[], exam: ExamConfig): Comparison {
  const rows = [...results].sort((a, b) => byDate(b, a)).map((result) => {
    const e = withPattern(exam, result.pattern);
    const all = overall(result, exam);
    const bare = marksOnly(result);
    const section = (id: string) => {
      const s = result.sections.find((x) => x.sectionId === id);
      if (!s) return null;
      const { score, max } = scoreOf(s, markingOf(id, e));
      return score / max;
    };
    return { result, score: bare ? null : all, values: [all.score / all.max, bare ? null : all.accuracy, bare ? null : all.attemptRate, ...exam.sections.map((s) => section(s.id))] };
  });
  const columns = ['Score', 'Accuracy', 'Attempted', ...exam.sections.map((s) => s.shortName)];
  return {
    columns,
    rows,
    average: columns.map((_, i) => {
      const known = rows.flatMap((r) => r.values[i] ?? []);
      return known.length ? mean(known) : null;
    }),
  };
}

const MOVED = 0.03; // three points of a hundred; less is noise
const SWING = 0.15;

/** What several tests say together. Each sentence needs enough tests behind it, or it is left out. */
export function insights(results: Result[], exam: ExamConfig): { title: string; detail: string }[] {
  const { rows, average } = compare(results, exam);
  if (rows.length < 2) return [];
  const pct = (n: number) => `${Math.round(n * 100)}%`.replace('-', '−');
  const tests = (n: number) => (n === 1 ? 'test' : `${n} tests`);
  const out: { title: string; detail: string }[] = [];
  const score = rows.map((r) => r.values[0]!);

  // Newer half against older half; with two or three tests, the latest against the rest.
  const newer = rows.length >= 4 ? Math.floor(rows.length / 2) : 1;
  const [now, before] = [mean(score.slice(0, newer)), mean(score.slice(newer))];
  const change = now - before;
  out.push({
    title: change >= MOVED ? 'Your score is going up' : change <= -MOVED ? 'Your score is going down' : 'Your score is holding steady',
    detail: `Your latest ${tests(newer)} ${newer === 1 ? 'was' : 'averaged'} ${pct(now)}, against ${pct(before)} in the ${tests(rows.length - newer)} before.`,
  });

  const [high, low] = [Math.max(...score), Math.min(...score)];
  const at = (n: number) => rows[score.indexOf(n)].result.name;
  if (high - low >= SWING) out.push({ title: 'Your results swing a lot', detail: `From ${pct(low)} in ${at(low)} to ${pct(high)} in ${at(high)}. Open both and see what you did differently: attempts, order or time.` });

  const sections = exam.sections.flatMap((s, i) => {
    if (s.separate) return [];
    const values = rows.map((r) => r.values[3 + i]);
    const known = values.flatMap((v) => v ?? []);
    if (known.length < 2) return [];
    return [{ name: s.shortName, average: average[3 + i]!, change: known[0] - known.at(-1)! }];
  });
  if (sections.length > 1) {
    const by = [...sections].sort((a, b) => b.average - a.average);
    const last = by.at(-1)!;
    if (by[0].average - last.average >= MOVED) out.push({ title: `${last.name} holds you back`, detail: `It averages ${pct(last.average)} of its marks. ${by[0].name}, your strongest, averages ${pct(by[0].average)}.` });
    const moved = [...sections].sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
    if (Math.abs(moved.change) >= 2 * MOVED) out.push({ title: `${moved.name} changed the most`, detail: `${moved.change > 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(moved.change) * 100)} points from your first test to your latest.` });
  }

  const counted = rows.filter((r) => r.score).sort((a, b) => b.score!.attemptRate - a.score!.attemptRate);
  if (counted.length >= 4) {
    const half = Math.floor(counted.length / 2);
    const [more, fewer] = [counted.slice(0, half), counted.slice(-half)].map((list) => ({ score: mean(list.map((r) => r.values[0]!)), attempted: mean(list.map((r) => r.values[2]!)) }));
    if (more.attempted - fewer.attempted >= MOVED && Math.abs(more.score - fewer.score) >= MOVED) {
      const better = more.score > fewer.score;
      out.push({
        title: better ? 'You score more when you attempt more' : 'You score more when you attempt fewer',
        detail: `Attempting about ${pct(more.attempted)} gave you ${pct(more.score)} on average; about ${pct(fewer.attempted)} gave ${pct(fewer.score)}. ${better ? 'Keep pushing attempts while accuracy holds.' : 'Leave the ones you are unsure of.'}`,
      });
    }
  }

  // Topics that keep costing marks, among tests where that section's topics were entered.
  const repeat = mainSections(exam)
    .flatMap((s) => {
      const parts = rows.flatMap((r) => r.result.sections.filter((x) => x.sectionId === s.id && x.topics.length > 0));
      return s.topics.map((t) => ({ name: t.name, of: parts.length, missed: parts.filter((p) => p.topics.some((x) => x.topicId === t.id && x.wrong + x.skipped > 0)).length, perPaper: t.perPaper }));
    })
    .filter((t) => t.missed >= 2 && t.missed >= t.of / 2)
    .sort((a, b) => b.missed - a.missed || b.perPaper - a.perPaper)
    .slice(0, 3);
  if (repeat.length > 0) out.push({ title: 'The same topics keep costing you', detail: `${repeat.map((t) => `${t.name} (${t.missed} of ${t.of} tests)`).join(', ')}. One slip is chance; this is a habit worth fixing first.` });
  return out;
}
