import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Session } from '../engine/types';

/**
 * All data stays in this browser's IndexedDB. One store holds every attempt;
 * an attempt with status "in-progress" is a test that can be resumed.
 */
interface MockDB extends DBSchema {
  attempts: {
    key: string;
    value: Session;
    indexes: { byExam: string };
  };
}

const DB_NAME = 'mock-test';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MockDB> | null> | null = null;

/**
 * Some browsers block IndexedDB (strict private modes, sandboxed frames).
 * Then attempts are kept in memory instead: the test still works, but
 * nothing survives a reload. `isPersistent()` tells the UI which applies.
 */
const memory = new Map<string, Session>();

function db() {
  // Promise.resolve().then() also catches a synchronous throw when IndexedDB is missing.
  dbPromise ??= Promise.resolve()
    .then(() =>
      openDB<MockDB>(DB_NAME, DB_VERSION, {
        upgrade(database) {
          const store = database.createObjectStore('attempts', { keyPath: 'id' });
          store.createIndex('byExam', 'examId');
        },
      }),
    )
    .catch(() => null);
  return dbPromise;
}

export async function isPersistent(): Promise<boolean> {
  return (await db()) !== null;
}

export async function saveAttempt(session: Session): Promise<void> {
  const value = { ...session, updatedAt: Date.now() };
  const d = await db();
  if (d) await d.put('attempts', value);
  else memory.set(value.id, structuredClone(value));
}

export async function getAttempt(id: string): Promise<Session | undefined> {
  const d = await db();
  if (d) return d.get('attempts', id);
  const s = memory.get(id);
  return s && structuredClone(s);
}

/** All attempts, newest first. */
export async function listAttempts(examId?: string): Promise<Session[]> {
  const d = await db();
  const all = d
    ? examId
      ? await d.getAllFromIndex('attempts', 'byExam', examId)
      : await d.getAll('attempts')
    : [...memory.values()].filter((s) => !examId || s.examId === examId).map((s) => structuredClone(s));
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteAttempt(id: string): Promise<void> {
  const d = await db();
  if (d) await d.delete('attempts', id);
  else memory.delete(id);
}
