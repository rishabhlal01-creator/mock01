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

let dbPromise: Promise<IDBPDatabase<MockDB>> | null = null;

function db() {
  dbPromise ??= openDB<MockDB>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      const store = database.createObjectStore('attempts', { keyPath: 'id' });
      store.createIndex('byExam', 'examId');
    },
  });
  return dbPromise;
}

export async function saveAttempt(session: Session): Promise<void> {
  await (await db()).put('attempts', { ...session, updatedAt: Date.now() });
}

export async function getAttempt(id: string): Promise<Session | undefined> {
  return (await db()).get('attempts', id);
}

/** All attempts, newest first. */
export async function listAttempts(examId?: string): Promise<Session[]> {
  const d = await db();
  const all = examId ? await d.getAllFromIndex('attempts', 'byExam', examId) : await d.getAll('attempts');
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteAttempt(id: string): Promise<void> {
  await (await db()).delete('attempts', id);
}
