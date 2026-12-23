import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionReducer, type SessionAction } from '../engine/session';
import type { Session } from '../engine/types';
import { getAttempt, isPersistent, saveAttempt } from '../storage/db';

/**
 * Longest stretch one tick may count. Browsers slow timers in background
 * tabs (to about once a minute), so ticks can be long; but if the computer
 * sleeps, we don't want to spend hours of exam time at once.
 */
const MAX_TICK_MS = 90_000;

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; session: Session };

/**
 * Loads an attempt, runs its clock while this page is open, and saves every
 * change to IndexedDB. The clock stops when the page is closed and carries
 * on from the saved time when the test is resumed.
 */
export function useTestSession(id: string) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    getAttempt(id)
      .then((s) => !cancelled && setState(s ? { status: 'ready', session: s } : { status: 'missing' }))
      .catch((e: unknown) => !cancelled && setState({ status: 'error', message: String(e) }));
    return () => {
      cancelled = true;
    };
  }, [id]);

  /** When exam time was last counted, on the performance.now() clock. */
  const countedAt = useRef<number | null>(null);

  // Counts the time since the last call before applying the action, so time
  // always goes to the question that was on screen, not the one moved to.
  const dispatch = useCallback((action?: SessionAction) => {
    const at = performance.now();
    const ms = countedAt.current === null ? 0 : Math.min(at - countedAt.current, MAX_TICK_MS);
    countedAt.current = at;
    const now = Date.now();
    setState((st) => {
      if (st.status !== 'ready') return st;
      const ticked = sessionReducer(st.session, { type: 'tick', ms, now });
      // If time ran out just now, the action was meant for the section that has locked.
      const stale = ticked.sectionIndex !== st.session.sectionIndex;
      return { ...st, session: action && !stale ? sessionReducer(ticked, action) : ticked };
    });
  }, []);

  const session = state.status === 'ready' ? state.session : null;

  // Save after every change, including each tick, so a refresh loses at most a second.
  useEffect(() => {
    if (!session) return;
    saveAttempt(session).then(
      async () => setSaveError(!(await isPersistent())),
      () => setSaveError(true),
    );
  }, [session]);

  const running = session?.status === 'in-progress';
  useEffect(() => {
    if (!running) return;
    countedAt.current = performance.now();
    const timer = setInterval(() => dispatch(), 1000);
    return () => {
      clearInterval(timer);
      countedAt.current = null;
    };
  }, [running, dispatch]);

  return { state, dispatch, saveError };
}
