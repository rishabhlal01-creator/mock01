import { useCallback, useEffect, useState } from 'react';
import { exam } from '../config/exams';
import type { Result } from '../engine/types';
import { getTarget, listResults, saveTarget } from '../storage/db';

type Data = { results: Result[]; target: number | null };
type Load = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & Data);

/** Saved results (newest first) and the target score. */
export function useResults() {
  const [state, setState] = useState<Load>({ status: 'loading' });
  const reload = useCallback(() => {
    Promise.all([listResults(exam.id), getTarget(exam.id)]).then(
      ([results, target]) => setState({ status: 'ready', results, target }),
      () => setState({ status: 'error' }),
    );
  }, []);
  useEffect(reload, [reload]);

  const setTarget = useCallback((target: number | null) => {
    setState((s) => (s.status === 'ready' ? { ...s, target } : s));
    void saveTarget(exam.id, target);
  }, []);
  return { state, reload, setTarget };
}
