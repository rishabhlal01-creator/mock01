import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRight, Clock, Download, History, Play, Star, Trash2 } from 'lucide-react';
import { exams, getExam, type ExamEntry } from '../config/exams';
import { sectionStats } from '../engine/analytics';
import { scoreSession } from '../engine/scoring';
import type { Session } from '../engine/types';
import { useAttempts } from '../hooks/useAttempts';
import { useExamCounts } from '../hooks/useExamCounts';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { formatClock, formatDate, formatPercent, formatScore } from '../lib/format';
import { cn } from '../lib/cn';
import { deleteAttempt } from '../storage/db';
import { SectionIcon } from '../components/SectionIcon';
import { Artwork } from '../components/ui/Artwork';
import { AppShell } from '../components/ui/AppShell';
import { OutcomeBar } from '../components/ui/Bars';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Dialog';
import { Ring } from '../components/ui/Ring';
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
      <section className="mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-10">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-light sm:text-5xl">
            <span className="block">{greeting()},</span>
            <span className="block">ready to practise?</span>
          </h1>
          <p className="max-w-md text-base text-text-muted">
            Sit a calm, realistic mock. Then know exactly what to study next.
          </p>
        </div>
        {install && (
          <Button icon={<Download size={16} strokeWidth={1.75} aria-hidden />} onClick={install}>
            Install app
          </Button>
        )}
      </section>

      {inProgress.length > 0 && (
        <section aria-labelledby="resume" className="mb-6 flex flex-col gap-4">
          <h2 id="resume" className="sr-only">
            Continue where you left off
          </h2>
          {inProgress.map((a) => (
            <ResumeCard key={a.id} attempt={a} onDiscard={() => setDiscard(a)} />
          ))}
        </section>
      )}

      <section aria-label="Exams" className="mb-6 flex flex-col gap-6">
        {exams.map((e) => (
          <ExamCard key={e.config.id} exam={e} attempts={done.filter((a) => a.examId === e.config.id)} />
        ))}
      </section>

      <section aria-labelledby="past" className="mt-10 flex flex-col gap-4">
        <h2 id="past" className="text-lg font-normal">
          Recent tests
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
    <Card className="flex animate-rise flex-wrap items-center gap-4 p-4 sm:p-6">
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

function ExamCard({ exam, attempts }: { exam: ExamEntry; attempts: Session[] }) {
  const { config } = exam;
  const counts = useExamCounts(exam);
  const fullCount = config.sections.reduce((n, s) => n + s.questionCount, 0);
  const minutes = config.sections.reduce((n, s) => n + s.durationMinutes, 0);
  const available = counts?.reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="relative animate-rise overflow-hidden rounded-xl bg-surface shadow-e2 glass-edge">
        <Artwork className="absolute inset-0 size-full object-[72%_0] max-sm:h-64 max-sm:mask-fade-down sm:object-[80%_50%]" />
        <div className="relative p-3 pt-56 sm:flex sm:min-h-92 sm:max-w-md sm:items-center sm:p-6">
          <div className="relative flex w-full flex-col gap-5 rounded-lg p-6 glass-art glass-edge sm:p-8">
            <p className="flex items-center gap-2 text-sm text-text-muted">
              <Star size={14} className="fill-current text-accent" aria-hidden />
              Full mock test
            </p>
            <div className="flex flex-col gap-2">
              <h2 className="text-3xl font-light">{config.name}</h2>
              <p className="text-sm text-text-muted tabular">
                {minutes} min · {config.sections.length} sections · +{config.marking.correct} /{' '}
                {formatScore(config.marking.wrong)}
              </p>
              {available !== undefined && available < fullCount && (
                <p className="text-sm text-text-muted">
                  Sample set: {available} of {fullCount} questions so far
                </p>
              )}
            </div>
            <Link to={`/exam/${config.id}`} className={buttonClass('primary', 'self-start')}>
              <Play size={16} strokeWidth={1.75} aria-hidden />
              Start session
            </Link>
          </div>
        </div>
      </div>
      <SectionTiles exam={exam} attempts={attempts} />
    </>
  );
}

/** One tile per section, with accuracy so far. The weakest glows gold: focus there. */
function SectionTiles({ exam, attempts }: { exam: ExamEntry; attempts: Session[] }) {
  const { config } = exam;
  const stats = sectionStats(attempts, config.marking);
  const attempted = stats.filter((s) => s.correct + s.wrong > 0);
  const lowest = Math.min(...attempted.map((s) => s.accuracy));
  const focus = lowest < 1 ? attempted.find((s) => s.accuracy === lowest)?.id : undefined;
  return (
    <Card className="flex animate-rise flex-col gap-5 p-4 sm:p-6" style={{ animationDelay: '80ms' }}>
      <h2 className="text-base font-normal">Sections</h2>
      <ul className="grid grid-cols-4 gap-1 sm:gap-2">
        {config.sections.map((s) => {
          const stat = attempted.find((x) => x.id === s.id);
          const isFocus = s.id === focus;
          return (
            <li key={s.id}>
              <Link
                to={attempts.length ? `/analytics/${config.id}?section=${s.id}` : `/exam/${config.id}`}
                className="group flex flex-col items-center gap-2 rounded-md text-center"
              >
                <span
                  className={cn(
                    'relative flex size-14 items-center justify-center rounded-md shadow-e0 glass-edge transition-transform duration-(--m-base) ease-standard group-hover:-translate-y-0.5 sm:size-16',
                    isFocus ? 'bg-accent-subtle text-accent' : 'bg-secondary text-text',
                  )}
                >
                  <SectionIcon icon={s.icon} />
                </span>
                <span className="text-xs sm:text-sm">{s.shortName}</span>
                {stat && (
                  <span className={cn('text-xs tabular', isFocus ? 'text-accent' : 'text-text-subtle')}>
                    {formatPercent(stat.accuracy)}
                    {isFocus && <span className="block font-medium">Focus</span>}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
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
        className="group flex items-center gap-4 p-4 transition-colors duration-(--m-fast) hover:bg-surface-subtle sm:px-6"
      >
        <Ring value={overall.score / overall.maxScore} className="size-14">
          <span className="text-sm font-medium tabular">{formatScore(overall.score)}</span>
        </Ring>
        <div className="min-w-0 flex-1 sm:w-52 sm:flex-none">
          <p className="truncate text-base">{exam.name}</p>
          <p className="text-xs text-text-subtle tabular">
            {formatDate(attempt.submittedAt ?? attempt.createdAt)} · {formatPercent(overall.accuracy)} accuracy
          </p>
        </div>
        <div className="hidden flex-1 sm:block">
          <OutcomeBar counts={overall} legend={false} />
        </div>
        <span className="relative flex size-touch shrink-0 items-center justify-center rounded-full bg-secondary shadow-e0 glass-edge">
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden />
        </span>
      </Link>
    </li>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}
