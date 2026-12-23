import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const listeners = new Set<() => void>();

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** Browser bar colours; keep in step with --c-canvas and the script in index.html. */
const BAR = { dark: '#3b4238', light: '#dfd4c6' };

function toggle() {
  const next: Theme = current() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[next]);
  try {
    localStorage.setItem('theme', next);
  } catch {
    /* storage may be blocked; the toggle still works for this visit */
  }
  listeners.forEach((fn) => fn());
}

/** The active theme. Every component that uses it updates together. */
export function useThemeName(): Theme {
  return useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, current);
}

/** Starts from the device setting (see index.html); a choice is remembered. */
export function useTheme() {
  return { theme: useThemeName(), toggle };
}
