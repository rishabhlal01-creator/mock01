import { useCallback, useEffect, useState } from 'react';
import { exam } from '../config/exams';
import type { StudyPlan } from '../engine/plan';
import type { Result } from '../engine/types';
import { getPlan, getTarget, listResults, savePlan, saveTarget } from '../storage/db';

type Data = { results: Result[]; target: number | null; plan: StudyPlan | null };
type Load = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & Data);

/** Saved results (newest first), the target score and the study plan. */
export function useResults() {
  const [state, setState] = useState<Load>({ status: 'loading' });
  const reload = useCallback(() => {
    Promise.all([listResults(exam.id), getTarget(exam.id), getPlan(exam.id)]).then(
      ([results, target, plan]) => setState({ status: 'ready', results, target, plan }),
      () => setState({ status: 'error' }),
    );
  }, []);
  useEffect(reload, [reload]);

  const setTarget = useCallback((target: number | null) => {
    setState((s) => (s.status === 'ready' ? { ...s, target } : s));
    void saveTarget(exam.id, target);
  }, []);
  const setPlan = useCallback((plan: StudyPlan | null) => {
    setState((s) => (s.status === 'ready' ? { ...s, plan } : s));
    void savePlan(exam.id, plan);
  }, []);
  return { state, reload, setTarget, setPlan };
}
