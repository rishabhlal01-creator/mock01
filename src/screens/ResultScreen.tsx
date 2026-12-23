import { Link, Navigate, useParams } from 'react-router';
import { ArrowRight, ChartNoAxesColumn, Lightbulb, ListChecks, RotateCcw } from 'lucide-react';
import { getExam, type ExamEntry } from '../config/exams';
import { topicStats, weakestTopics } from '../engine/analytics';
import { scoreSession } from '../engine/scoring';
import type { Session } from '../engine/types';
import { useAttempt } from '../hooks/useAttempts';
import { useCountUp } from '../hooks/useCountUp';
import { formatDate, formatDuration, formatPercent, formatScore } from '../lib/format';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { OutcomeBar } from '../components/ui/Bars';
import { buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Ring } from '../components/ui/Ring';
import { Skeleton } from '../components/ui/Skeleton';
import { Stat } from '../components/ui/Stat';
import { EmptyState, ErrorState } from '../components/ui/State';

const primaryLink = buttonClass('primary');
const secondaryLink = buttonClass('secondary');

export function ResultScreen() {
  const { attemptId = '' } = useParams();
  const state = useAttempt(attemptId);

  if (state.status === 'loading') {
    return (
      <AppShell>
        <Skeleton className="mb-8 h-10 w-48" />
        <Skeleton className="h-56" />
      </AppShell>
    );
  }
  if (state.status === 'error' || !state.data) {
    return (
      <AppShell>
        <ErrorState
          title="Result not found"
          description="This attempt isn't saved in this browser."
          action={<Link to="/" className={secondaryLink}>Go to home</Link>}
        />
      </AppShell>
    );
  }
  const session = state.data;
  if (session.status === 'in-progress') return <Navigate to={`/test/${session.id}`} replace />;
  const exam = getExam(session.examId);
  if (!exam) return <AppShell><EmptyState title="This exam is no longer available" /></AppShell>;
  return <Result session={session} exam={exam} />;
}

function Result({ session, exam }: { session: Session; exam: ExamEntry }) {
  const { config, practiceTips } = exam;
  const { overall, sections } = scoreSession(session, config.marking);
  const weak = weakestTopics(topicStats([session]));
  const shown = useCountUp(overall.score);
  const attempted = overall.correct + overall.wrong;
  const lost = overall.wrong * Math.abs(config.marking.wrong);

  return (
    <AppShell>
      <PageHeader
        title="Your result"
        description={`${config.name} · ${formatDate(session.submittedAt ?? session.createdAt)}`}
      />

      <div className="flex flex-col gap-6">
        <Card className="grid animate-rise gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <Ring value={shown / overall.maxScore} className="size-48">
              <p className="font-display text-4xl font-semibold tabular" aria-hidden>
                {formatScore(shown === overall.score ? shown : Math.round(shown))}
              </p>
              <p className="text-sm text-text-muted tabular" aria-hidden>
                out of {overall.maxScore}
              </p>
              <p className="sr-only">
                Score: {formatScore(overall.score)} out of {overall.maxScore}
              </p>
            </Ring>
            <div className="w-full min-w-0 flex-1">
              <OutcomeBar counts={overall} />
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-6 border-border md:border-l md:pl-8">
            <Stat label="Accuracy" value={formatPercent(overall.accuracy)} note="of answered questions" />
            <Stat label="Answered" value={`${attempted}/${overall.total}`} />
            <Stat label="Time used" value={formatDuration(overall.timeMs)} />
            <Stat label="Marks lost" value={lost === 0 ? '0' : `−${formatScore(lost)}`} note="to wrong answers" />
          </dl>
        </Card>

        <Card className="flex animate-rise flex-col gap-4 p-6 sm:p-8" style={{ animationDelay: '80ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Lightbulb size={18} aria-hidden className="text-accent" />
              Study next
            </h2>
            <Link to={`/analytics/${config.id}`} className="inline-flex min-h-touch items-center text-sm font-medium text-accent hover:underline">
              Full analytics
            </Link>
          </div>
          {weak.length === 0 ? (
            <p className="text-sm text-text-muted">Every question right. Try a harder set or keep your streak going.</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-3">
              {weak.map((t) => (
                <li key={t.sectionId + t.topic} className="flex flex-col gap-2 rounded-md bg-surface-subtle p-4">
                  <p className="text-sm font-semibold">{t.topic}</p>
                  <p className="text-xs text-text-subtle">
                    {t.sectionName} · {t.correct} of {t.total} correct
                  </p>
                  <p className="text-sm text-text-muted">{practiceTips[t.topic] ?? 'Revise the basics, then practise timed questions.'}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="animate-rise overflow-hidden" style={{ animationDelay: '160ms' }}>
          <h2 className="px-6 pt-6 font-display text-lg font-semibold sm:px-8">By section</h2>
          <ul className="divide-y divide-border">
            {sections.map((s) => (
              <li key={s.id} className="grid gap-3 px-6 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_calc(var(--spacing)*20)] sm:items-center sm:gap-6 sm:px-8">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-text-subtle tabular">
                    {formatDuration(s.timeMs)} · {formatPercent(s.accuracy)} accuracy
                  </p>
                </div>
                <OutcomeBar counts={s} legend={false} />
                <p className="text-sm font-semibold tabular sm:text-right">
                  {formatScore(s.score)} <span className="font-normal text-text-subtle">/ {s.maxScore}</span>
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Link to={`/review/${session.id}`} className={primaryLink}>
            <ListChecks size={16} aria-hidden />
            Review answers
          </Link>
          {overall.wrong > 0 && (
            <Link to={`/review/${session.id}?show=wrong`} className={secondaryLink}>
              Review {overall.wrong} wrong
            </Link>
          )}
          <Link to={`/analytics/${config.id}`} className={secondaryLink}>
            <ChartNoAxesColumn size={16} aria-hidden />
            Analytics
          </Link>
          <Link to={`/exam/${config.id}`} className={secondaryLink}>
            <RotateCcw size={16} aria-hidden />
            Take another test
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
