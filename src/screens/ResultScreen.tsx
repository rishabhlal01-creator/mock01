import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getExam } from '../config/exams';
import { scoreSession } from '../engine/scoring';
import type { Session } from '../engine/types';
import { formatPercent, formatScore } from '../lib/format';
import { getAttempt } from '../storage/db';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';

/** Temporary result for phase 1. Phase 2 builds the full result, review and analytics. */
export function ResultScreen() {
  const { attemptId = '' } = useParams();
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    getAttempt(attemptId).then((s) => setSession(s ?? null));
  }, [attemptId]);

  if (!session) return <Skeleton className="mx-auto mt-16 h-40 max-w-md" />;
  const exam = getExam(session.examId)!.config;
  const { overall } = scoreSession(session, exam.marking);
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-16">
      <Card className="flex animate-scale-in flex-col gap-2 p-8 text-center">
        <p className="text-sm text-text-muted">Your score</p>
        <p className="text-3xl font-semibold tabular">
          {formatScore(overall.score)} <span className="text-text-subtle">/ {overall.maxScore}</span>
        </p>
        <p className="text-sm text-text-muted tabular">
          {overall.correct} correct · {overall.wrong} wrong · {overall.skipped} skipped · {formatPercent(overall.accuracy)} accuracy
        </p>
      </Card>
      <Link to="/" className="text-center text-sm font-medium text-accent hover:underline">
        Back to home
      </Link>
    </main>
  );
}
