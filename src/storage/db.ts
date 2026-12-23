import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { StudyPlan } from '../engine/plan';
import type { Result } from '../engine/types';

/** Everything stays in this browser: results, the target score and the study plan for each exam. */
interface AnalysisDB extends DBSchema {
  results: { key: string; value: Result };
  targets: { key: string; value: number };
  plans: { key: string; value: StudyPlan };
}

let opened: Promise<IDBPDatabase<AnalysisDB> | null> | null = null;

/** Used when the browser blocks IndexedDB: the app works, but a reload starts fresh. */
const memory = { results: new Map<string, Result>(), targets: new Map<string, number>(), plans: new Map<string, StudyPlan>() };

function db() {
  // Promise.resolve().then() also catches a synchronous throw when IndexedDB is missing.
  opened ??= Promise.resolve()
    .then(() =>
      openDB<AnalysisDB>('mock-analysis', 2, {
        upgrade(d, old) {
          if (old < 1) {
            d.createObjectStore('results', { keyPath: 'id' });
            d.createObjectStore('targets');
          }
          if (old < 2) d.createObjectStore('plans', { keyPath: 'examId' });
        },
      }),
    )
    .catch(() => null);
  return opened;
}

export async function isPersistent(): Promise<boolean> {
  return (await db()) !== null;
}

export async function saveResult(r: Result): Promise<void> {
  const d = await db();
  if (d) await d.put('results', r);
  else memory.results.set(r.id, structuredClone(r));
}

/** All results for an exam, newest test first. */
export async function listResults(examId: string): Promise<Result[]> {
  const d = await db();
  const all = d ? await d.getAll('results') : [...memory.results.values()];
  return all
    .filter((r) => r.examId === examId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export async function deleteResult(id: string): Promise<void> {
  const d = await db();
  if (d) await d.delete('results', id);
  else memory.results.delete(id);
}

export async function getTarget(examId: string): Promise<number | null> {
  const d = await db();
  return (d ? await d.get('targets', examId) : memory.targets.get(examId)) ?? null;
}

export async function saveTarget(examId: string, target: number | null): Promise<void> {
  const d = await db();
  if (target === null) {
    if (d) await d.delete('targets', examId);
    else memory.targets.delete(examId);
  } else if (d) await d.put('targets', target, examId);
  else memory.targets.set(examId, target);
}

export async function getPlan(examId: string): Promise<StudyPlan | null> {
  const d = await db();
  return (d ? await d.get('plans', examId) : memory.plans.get(examId)) ?? null;
}

export async function savePlan(examId: string, plan: StudyPlan | null): Promise<void> {
  const d = await db();
  if (plan === null) {
    if (d) await d.delete('plans', examId);
    else memory.plans.delete(examId);
  } else if (d) await d.put('plans', plan);
  else memory.plans.set(examId, structuredClone(plan));
}
