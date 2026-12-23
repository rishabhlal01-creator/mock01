import { useCallback, useEffect, useState } from 'react';
import { sessionReducer, type SessionAction } from '../engine/session';
import type { Session } from '../engine/types';
import { getAttempt, saveAttempt } from '../storage/db';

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

  const dispatch = useCallback((action: SessionAction) => {
    setState((st) => (st.status === 'ready' ? { ...st, session: sessionReducer(st.session, action) } : st));
  }, []);

  const session = state.status === 'ready' ? state.session : null;

  // Save after every change, including each tick, so a refresh loses at most a second.
  useEffect(() => {
    if (!session) return;
    saveAttempt(session).then(
      () => setSaveError(false),
      () => setSaveError(true),
    );
  }, [session]);

  const running = session?.status === 'in-progress';
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const ms = Math.min(now - last, MAX_TICK_MS);
      last = now;
      dispatch({ type: 'tick', ms, now: Date.now() });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, dispatch]);

  return { state, dispatch, saveError };
}
