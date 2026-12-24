import { markingOf, marksOnly, overall, scoreOf, withPattern, type Score } from './score';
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
