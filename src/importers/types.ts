import { emptyDraft, type Draft } from '../engine/draft';
import { OVERALL, type ExamConfig } from '../engine/types';

/** What an importer managed to read. It only fills the form; the student checks it before saving. */
export interface Imported {
  sections: Record<string, { total: number; right: number; wrong: number; marks?: number; percentile?: number; minutes?: number }>;
  topics?: Record<string, { right: number; wrong: number; skipped: number }>;
  rank?: number;
  takers?: number;
  percentile?: number;
  /** Things the student should look at. */
  notes: string[];
}

export type ImportResult = { ok: true; data: Imported } | { ok: false; error: string };

export const fail = (error: string): ImportResult => ({ ok: false, error });

/**
 * Puts imported numbers in the form. Sections the import doesn't cover keep
 * what was already typed, so a test can be filled in one section at a time.
 */
export function fillDraft(d: Draft, data: Imported, exam: ExamConfig): Draft {
  const str = (n: number | undefined) => (n === undefined ? '' : String(n));
  const whole = OVERALL in data.sections;
  const blank = emptyDraft(exam, d.pattern).sections;
  const base = whole ? { ...d, sections: blank } : d;
  const sections = { ...base.sections };
  for (const [id, s] of Object.entries(data.sections)) {
    sections[id] = { ...blank[id], total: str(s.total), right: str(s.right), wrong: str(s.wrong), marks: str(s.marks), percentile: str(s.percentile), minutes: str(s.minutes) };
  }
  // Topics of the sections being replaced go; the rest stay.
  const replaced = new Set(exam.sections.filter((s) => s.id in data.sections).flatMap((s) => s.topics.map((t) => t.id)));
  const topics = Object.fromEntries([
    ...Object.entries(whole ? {} : d.topics).filter(([id]) => !replaced.has(id)),
    ...Object.entries(data.topics ?? {}).map(([id, t]) => [id, { right: str(t.right), wrong: str(t.wrong), skipped: str(t.skipped) }]),
  ]);
  const keep = (n: number | undefined, old: string) => (n === undefined ? old : String(n));
  return {
    ...d,
    scope: whole ? 'overall' : 'sections',
    method: 'counts',
    sections,
    topics,
    rank: keep(data.rank, d.rank),
    takers: keep(data.takers, d.takers),
    percentile: keep(data.percentile, d.percentile),
  };
}
