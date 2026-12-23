import { useCallback, useEffect, useState } from 'react';
import type { Session } from '../engine/types';
import { getAttempt, listAttempts } from '../storage/db';

type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/** All saved attempts (optionally for one exam), newest first. */
export function useAttempts(examId?: string) {
  const [state, setState] = useState<Load<Session[]>>({ status: 'loading' });
  const reload = useCallback(() => {
    listAttempts(examId).then(
      (data) => setState({ status: 'ready', data }),
      () => setState({ status: 'error' }),
    );
  }, [examId]);
  useEffect(reload, [reload]);
  return { state, reload };
}

/** One attempt by id; `data` is null when it doesn't exist. */
export function useAttempt(id: string) {
  const [state, setState] = useState<Load<Session | null>>({ status: 'loading' });
  useEffect(() => {
    let live = true;
    getAttempt(id).then(
      (s) => live && setState({ status: 'ready', data: s ?? null }),
      () => live && setState({ status: 'error' }),
    );
    return () => {
      live = false;
    };
  }, [id]);
  return state;
}
