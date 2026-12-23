import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, ChevronRight, Clock, Download, History, Play, Trash2 } from 'lucide-react';
import { exams, getExam, type ExamEntry } from '../config/exams';
import { scoreSession } from '../engine/scoring';
import type { Session } from '../engine/types';
import { useAttempts } from '../hooks/useAttempts';
import { useExamCounts } from '../hooks/useExamCounts';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { formatClock, formatDate, formatPercent, formatScore } from '../lib/format';
import { deleteAttempt } from '../storage/db';
import { HeroArt } from '../components/HeroArt';
import { AppShell } from '../components/ui/AppShell';
import { OutcomeBar } from '../components/ui/Bars';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Dialog';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/State';

export function HomeScreen() {
  const { state, reload } = useAttempts();
  const install = useInstallPrompt();
  const [discard, setDiscard] = useState<Session | null>(null);

  const attempts = state.status === 'ready' ? state.data : [];
  const inProgress = attempts.filter((a) => a.status === 'in-progress');
  const done = attempts.filter((a) => a.status === 'submitted');

  return (
    <AppShell>
      <section className="mb-14 flex items-center justify-between gap-12">
        <div className="flex flex-col gap-5">
          <h1 className="max-w-2xl text-3xl font-semibold text-balance sm:text-4xl lg:text-5xl">
            Practise like it's the real exam. Then know exactly what to study next.
          </h1>
          <p className="max-w-xl text-base text-text-muted">
            Timed mock tests with section locking and negative marking, followed by a clear list of your weakest topics.
            Free, private, and it works offline.
          </p>
          {install && (
            <Button
              variant="secondary"
              className="self-start"
              icon={<Download size={16} aria-hidden />}
              onClick={install}
            >
              Install app
            </Button>
          )}
        </div>
        <HeroArt />
      </section>

      {inProgress.length > 0 && (
        <section aria-labelledby="resume" className="mb-12 flex flex-col gap-4">
          <h2 id="resume" className="font-display text-lg font-semibold">
            Continue where you left off
          </h2>
          {inProgress.map((a) => (
            <ResumeCard key={a.id} attempt={a} onDiscard={() => setDiscard(a)} />
          ))}
        </section>
      )}

      <section aria-labelledby="exams" className="mb-12 flex flex-col gap-4">
        <h2 id="exams" className="font-display text-lg font-semibold">
          Choose an exam
        </h2>
        <div className={exams.length > 1 ? 'grid gap-4 md:grid-cols-2' : 'grid gap-4'}>
          {exams.map((e) => (
            <ExamCard key={e.config.id} exam={e} />
          ))}
        </div>
      </section>

      <section aria-labelledby="past" className="flex flex-col gap-4">
        <h2 id="past" className="font-display text-lg font-semibold">
          Past attempts
        </h2>
        {state.status === 'loading' && (
          <Card className="flex flex-col gap-4 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </Card>
        )}
        {state.status === 'error' && (
          <Card>
            <ErrorState
              title="Couldn't load your attempts"
              description="Your browser blocked access to saved data. Private browsing can cause this."
              action={<Button onClick={reload}>Try again</Button>}
            />
          </Card>
        )}
        {state.status === 'ready' && done.length === 0 && (
          <Card>
            <EmptyState
              icon={<History size={22} aria-hidden />}
              title="No attempts yet"
              description="Finish your first test and your scores will show up here."
            />
          </Card>
        )}
        {done.length > 0 && (
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {done.map((a, i) => (
                <AttemptRow key={a.id} attempt={a} index={i} />
              ))}
            </ul>
          </Card>
        )}
      </section>

      <Modal
        open={discard !== null}
        onClose={() => setDiscard(null)}
        title="Discard this test?"
        footer={
          <>
            <Button onClick={() => setDiscard(null)}>Keep it</Button>
            <Button
              variant="danger"
              icon={<Trash2 size={16} aria-hidden />}
              onClick={async () => {
                if (discard) await deleteAttempt(discard.id);
                setDiscard(null);
                reload();
              }}
            >
              Discard
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">Your answers so far will be deleted. This can't be undone.</p>
      </Modal>
    </AppShell>
  );
}

function ResumeCard({ attempt, onDiscard }: { attempt: Session; onDiscard: () => void }) {
  const navigate = useNavigate();
  const exam = getExam(attempt.examId)?.config;
  const section = attempt.paper.sections[attempt.sectionIndex];
  return (
    <Card className="flex animate-rise flex-wrap items-center gap-4 border-accent/40 p-4 sm:p-6">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent">
        <Play size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold">{exam?.name ?? 'Test'}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-text-muted">
          <span>
            Section {attempt.sectionIndex + 1} of {attempt.paper.sections.length}: {section.name}
          </span>
          <span className="flex items-center gap-1 tabular">
            <Clock size={12} aria-hidden />
            {formatClock(attempt.sections[attempt.sectionIndex].remainingMs)} left
          </span>
        </p>
      </div>
      <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
        <Button variant="ghost" onClick={onDiscard}>
          Discard
        </Button>
        <Button variant="primary" onClick={() => navigate(`/test/${attempt.id}`)}>
          Resume
        </Button>
      </div>
    </Card>
  );
}

function ExamCard({ exam }: { exam: ExamEntry }) {
  const { config } = exam;
  const counts = useExamCounts(exam);
  const fullCount = config.sections.reduce((n, s) => n + s.questionCount, 0);
  const minutes = config.sections.reduce((n, s) => n + s.durationMinutes, 0);
  const available = counts?.reduce((a, b) => a + b, 0);
  return (
    <Link
      to={`/exam/${config.id}`}
      className="group flex flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-e1 transition-[border-color,box-shadow,transform] duration-(--m-base) ease-standard hover:-translate-y-0.5 hover:shadow-e2"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-display text-xl font-semibold">{config.name}</h3>
          <p className="text-sm text-text-muted">{config.description}</p>
        </div>
        <ArrowRight
          size={20}
          aria-hidden
          className="mt-1 shrink-0 text-text-subtle transition-transform duration-(--m-base) ease-standard group-hover:translate-x-1 group-hover:text-accent"
        />
      </div>
      <ul className="flex flex-wrap gap-2 text-xs text-text-muted">
        <li className="rounded-full bg-surface-subtle px-2.5 py-1">{config.sections.length} sections</li>
        <li className="rounded-full bg-surface-subtle px-2.5 py-1">{fullCount} questions</li>
        <li className="rounded-full bg-surface-subtle px-2.5 py-1">{minutes} min</li>
        <li className="rounded-full bg-surface-subtle px-2.5 py-1 tabular">
          +{config.marking.correct} / {formatScore(config.marking.wrong)}
        </li>
      </ul>
      {available !== undefined && available < fullCount && (
        <p className="text-xs text-text-subtle">Sample set: {available} questions available so far.</p>
      )}
    </Link>
  );
}

function AttemptRow({ attempt, index }: { attempt: Session; index: number }) {
  const exam = getExam(attempt.examId)?.config;
  if (!exam) return null;
  const { overall } = scoreSession(attempt, exam.marking);
  return (
    <li className="animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <Link
        to={`/result/${attempt.id}`}
        className="group flex items-center gap-4 px-4 py-4 transition-colors duration-(--m-fast) hover:bg-surface-subtle sm:px-6"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
          <div className="min-w-0 sm:w-48">
            <p className="truncate text-sm font-medium">{exam.name}</p>
            <p className="text-xs text-text-subtle">{formatDate(attempt.submittedAt ?? attempt.createdAt)}</p>
          </div>
          <div className="hidden flex-1 sm:block">
            <OutcomeBar counts={overall} legend={false} />
          </div>
        </div>
        <div className="w-28 shrink-0 text-right">
          <p className="text-sm font-semibold tabular">
            {formatScore(overall.score)} <span className="font-normal text-text-subtle">/ {overall.maxScore}</span>
          </p>
          <p className="text-xs text-text-subtle tabular">{formatPercent(overall.accuracy)} accuracy</p>
        </div>
        <ChevronRight
          size={18}
          aria-hidden
          className="shrink-0 text-text-subtle transition-transform duration-(--m-fast) group-hover:translate-x-0.5"
        />
      </Link>
    </li>
  );
}
