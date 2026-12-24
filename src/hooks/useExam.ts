import { useSyncExternalStore } from 'react';
import { exams, findExam } from '../config/exams';
import type { ExamConfig } from '../engine/types';

const KEY = 'exam';
const listeners = new Set<() => void>();

function remembered(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
let current: ExamConfig = findExam(remembered()) ?? exams[0];

/** Switches the whole app to another exam and remembers the choice. */
export function chooseExam(id: string) {
  const next = findExam(id);
  if (!next || next === current) return;
  current = next;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage may be blocked; the choice still holds for this visit */
  }
  listeners.forEach((fn) => fn());
}

/** The exam the app is showing. Every component that uses it updates together. */
export function useExam(): ExamConfig {
  return useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, () => current);
}
