import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StudyPlan } from '../engine/plan';
import type { Result } from '../engine/types';
import { getPlans, getTargets, listResults, savePlan, saveTarget } from '../storage/db';
import { useExam } from './useExam';

/** Everything saved, for every exam, so switching exams never waits. */
type Saved = { all: Result[]; targets: Record<string, number>; plans: Record<string, StudyPlan> };
type Load = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & Saved);

/** Saved results (newest first), the target score, section minimums and the study plan of the chosen exam. */
export function useResults() {
  const exam = useExam();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const reload = useCallback(() => {
    Promise.all([listResults(), getTargets(), getPlans()]).then(
      ([all, targets, plans]) => setLoad({ status: 'ready', all, targets, plans: Object.fromEntries(plans.map((p) => [p.examId, p])) }),
      () => setLoad({ status: 'error' }),
    );
  }, []);
  useEffect(reload, [reload]);

  const state = useMemo(() => {
    if (load.status !== 'ready') return load;
    const minimums = Object.fromEntries(exam.sections.flatMap((s) => (load.targets[`${exam.id}/${s.id}`] ? [[s.id, load.targets[`${exam.id}/${s.id}`]]] : [])));
    return { ...load, results: load.all.filter((r) => r.examId === exam.id), target: load.targets[exam.id] ?? null, minimums, plan: load.plans[exam.id] ?? null };
  }, [load, exam]);

  const put = useCallback((key: string, value: number | null) => {
    setLoad((s) => {
      if (s.status !== 'ready') return s;
      const { [key]: _, ...rest } = s.targets;
      return { ...s, targets: value === null ? rest : { ...rest, [key]: value } };
    });
    void saveTarget(key, value);
  }, []);
  const setTarget = useCallback((target: number | null) => put(exam.id, target), [put, exam.id]);
  const setMinimum = useCallback((sectionId: string, minimum: number | null) => put(`${exam.id}/${sectionId}`, minimum), [put, exam.id]);
  const setPlan = useCallback(
    (plan: StudyPlan) => {
      setLoad((s) => (s.status === 'ready' ? { ...s, plans: { ...s.plans, [plan.examId]: plan } } : s));
      void savePlan(plan.examId, plan);
    },
    [],
  );
  return { state, reload, setTarget, setMinimum, setPlan };
}
