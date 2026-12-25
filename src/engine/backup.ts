import { isDate } from './dates';
import { STEPS, type StudyPlan } from './plan';
import { fullMarks, sectionMarks } from './score';
import { OVERALL, type ExamConfig, type Result } from './types';

export interface Backup {
  app: 'mock-analysis';
  /** Version 1 held one exam, with a single `target` and `plan`. */
  version: 2;
  savedAt: string;
  results: Result[];
  /** By exam id, or "exam/section" for a section's own minimum. */
  targets: Record<string, number>;
  plans: StudyPlan[];
}
type Data = Pick<Backup, 'results' | 'targets' | 'plans'>;

export function makeBackup(data: Data, now: Date): string {
  const backup: Backup = { app: 'mock-analysis', version: 2, savedAt: now.toISOString(), ...data };
  return JSON.stringify(backup, null, 2);
}

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 200;

/** A file can be edited or damaged, so nothing is trusted: each result is checked and rebuilt field by field. */
export function readResult(v: unknown, exams: ExamConfig[]): Result | null {
  if (!obj(v) || !text(v.id) || !v.id || !isDate(v.date) || !amount(v.createdAt)) return null;
  const exam = exams.find((e) => e.id === v.examId);
  if (!exam || (v.pattern !== undefined && ![exam.pattern, ...(exam.older ?? [])].some((p) => p?.id === v.pattern))) return null;
  if ((v.kind !== 'mock' && v.kind !== 'real') || !text(v.name) || !text(v.platform) || !Array.isArray(v.sections) || v.sections.length === 0) return null;
  const seen = new Set<string>();
  const sections: Result['sections'] = [];
  for (const s of v.sections as unknown[]) {
    if (!obj(s) || !text(s.sectionId) || seen.has(s.sectionId) || !Array.isArray(s.topics)) return null;
    seen.add(s.sectionId);
    const config = exam.sections.find((x) => x.id === s.sectionId);
    if (!config && s.sectionId !== OVERALL) return null;
    if (!whole(s.total) || !whole(s.right) || !whole(s.wrong) || s.total === 0 || s.right + s.wrong > s.total) return null;
    if (s.minutes !== null && !amount(s.minutes)) return null;
    if (s.basis !== undefined && s.basis !== 'attempts' && s.basis !== 'marks') return null;
    if (s.percentile !== undefined && !(amount(s.percentile) && s.percentile <= 100)) return null;
    if (s.basis === 'marks' && (s.marks === undefined || s.right > 0 || s.wrong > 0)) return null;
    if (s.marks !== undefined && !(typeof s.marks === 'number' && Math.abs(s.marks) <= fullMarks(exam))) return null;
    const topics: Result['sections'][number]['topics'] = [];
    for (const t of s.topics as unknown[]) {
      if (!obj(t) || !whole(t.right) || !whole(t.wrong) || !whole(t.skipped) || !config?.topics.some((x) => x.id === t.topicId)) return null;
      topics.push({ topicId: t.topicId as string, right: t.right, wrong: t.wrong, skipped: t.skipped });
    }
    const sum = (k: 'right' | 'wrong' | 'skipped') => topics.reduce((n, t) => n + t[k], 0);
    if (sum('right') > s.right || sum('wrong') > s.wrong || sum('skipped') > s.total - s.right - s.wrong) return null;
    sections.push({ sectionId: s.sectionId, ...(s.percentile !== undefined && { percentile: s.percentile as number }), ...(s.basis !== undefined && { basis: s.basis }), total: s.total, right: s.right, wrong: s.wrong, ...(s.marks !== undefined && { marks: s.marks as number }), minutes: s.minutes as number | null, topics });
  }
  if (seen.has(OVERALL) && seen.size > 1) return null;
  const g = v.guesses;
  const guesses = obj(g) && whole(g.total) && whole(g.right) && g.total > 0 && g.right <= g.total ? { total: g.total, right: g.right } : null;
  return {
    id: v.id,
    examId: exam.id,
    ...(v.pattern !== undefined && { pattern: v.pattern as string }),
    kind: v.kind,
    platform: v.platform,
    name: v.name,
    date: v.date,
    createdAt: v.createdAt,
    sections,
    rank: whole(v.rank) ? v.rank : null,
    takers: whole(v.takers) ? v.takers : null,
    percentile: amount(v.percentile) && v.percentile <= 100 ? v.percentile : null,
    guesses,
  };
}

function readPlan(v: unknown, exams: ExamConfig[]): StudyPlan | null {
  const exam = obj(v) && exams.find((e) => e.id === v.examId);
  if (!obj(v) || !exam || !isDate(v.start) || !amount(v.createdAt) || !obj(v.prefs) || !obj(v.done)) return null;
  const known = new Set(exam.sections.flatMap((s) => s.topics.map((t) => t.id)));
  const ids = (list: unknown): list is string[] => Array.isArray(list) && list.every((x) => known.has(x as string));
  const p = v.prefs;
  if ((p.examDate !== null && !isDate(p.examDate)) || !amount(p.hoursPerDay) || !amount(p.daysPerWeek)) return null;
  if (!ids(v.leftOut) || !ids(v.finished) || !Array.isArray(v.weeks) || !Array.isArray(v.priorities)) return null;
  const weeksOk = v.weeks.every(
    (w: unknown) =>
      obj(w) && isDate(w.start) && (w.kind === 'study' || w.kind === 'final') && whole(w.mocks) && amount(w.reviseHours) &&
      Array.isArray(w.items) && w.items.every((x: unknown) => obj(x) && known.has(x.topicId as string) && amount(x.hours)),
  );
  const prioritiesOk = v.priorities.every((x: unknown) => obj(x) && known.has(x.topicId as string) && amount(x.stake) && amount(x.hours) && (x.basis === 'topic' || x.basis === 'section'));
  const doneOk = Object.entries(v.done).every(([id, steps]) => known.has(id) && Array.isArray(steps) && steps.every((s) => STEPS.includes(s)));
  return weeksOk && prioritiesOk && doneOk ? (v as unknown as StudyPlan) : null;
}

/** Keeps targets that belong to a known exam or section and fit its marks. */
function readTargets(v: unknown, exams: ExamConfig[]): Record<string, number> {
  if (!obj(v)) return {};
  const limits = new Map(exams.flatMap((e) => [[e.id, fullMarks(e)] as const, ...e.sections.map((s) => [`${e.id}/${s.id}`, sectionMarks(s)] as const)]));
  return Object.fromEntries(Object.entries(v).filter((x): x is [string, number] => amount(x[1]) && x[1] > 0 && x[1] <= (limits.get(x[0]) ?? 0)));
}

export type ReadBackup = { ok: true; backup: Data; skipped: number } | { ok: false; error: string };

export function readBackup(content: string, exams: ExamConfig[]): ReadBackup {
  let v: unknown;
  try {
    v = JSON.parse(content);
  } catch {
    return { ok: false, error: "This file can't be read. Choose a backup made by Mock Analysis" };
  }
  if (!obj(v) || v.app !== 'mock-analysis' || !Array.isArray(v.results)) return { ok: false, error: "This isn't a Mock Analysis backup" };
  if (v.version !== 1 && v.version !== 2) return { ok: false, error: 'This backup was made by a newer version. Refresh the app and try again' };
  const results = v.results.map((r) => readResult(r, exams)).filter((r) => r !== null);
  if (results.length === 0 && v.results.length > 0) return { ok: false, error: 'No usable results were found in this backup' };
  // Version 1 was written when SSC CGL, the first exam in the list, was the only one.
  const targets = v.version === 1 ? { [exams[0].id]: v.target } : v.targets;
  const plans = v.version === 1 ? [v.plan] : Array.isArray(v.plans) ? v.plans : [];
  return {
    ok: true,
    backup: { results, targets: readTargets(targets, exams), plans: plans.map((p) => readPlan(p, exams)).filter((p) => p !== null) },
    skipped: v.results.length - results.length,
  };
}
