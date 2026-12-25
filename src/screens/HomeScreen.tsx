import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Download, Info, Plus, Star } from 'lucide-react';
import { sectionTotals, topicAreas, trend } from '../engine/insights';
import { fullMarks, isNormalised, marksOnly, overall, scoreDoubt } from '../engine/score';
import type { ExamConfig, Result } from '../engine/types';
import { useExam } from '../hooks/useExam';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useResults } from '../hooks/useResults';
import { cn } from '../lib/cn';
import { formatDay, formatMarks, formatPercent, formatScore } from '../lib/format';
import { Block } from '../components/report/Block';
import { SectionIcon } from '../components/SectionIcon';
import { AppShell } from '../components/ui/AppShell';
import { Artwork } from '../components/ui/Artwork';
import { OutcomeBar } from '../components/ui/Bars';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Ring } from '../components/ui/Ring';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/State';

const TrendChart = lazy(() => import('../components/charts/TrendChart').then((m) => ({ default: m.TrendChart })));

export function HomeScreen() {
  const exam = useExam();
  const { state, reload } = useResults();
  const install = useInstallPrompt();
  const results = state.status === 'ready' ? state.results : [];

  return (
    <AppShell examSwitch>
      <section className="mb-8 flex flex-wrap items-end justify-between gap-6 sm:mb-10">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-light text-balance sm:text-5xl">
            <span className="block">{greeting()},</span>
            <span className="block">{results.length ? "here's where you stand" : 'how did your test go?'}</span>
          </h1>
          <p className="max-w-lg text-base text-pretty text-text-muted">Add your result from any mock or the real exam. See where you lost marks, and what to study next.</p>
        </div>
        {install && (
          <Button icon={<Download size={16} strokeWidth={1.75} aria-hidden />} onClick={install}>
            Install app
          </Button>
        )}
      </section>

      {state.status === 'loading' && <Skeleton className="h-92 rounded-xl" />}
      {state.status === 'error' && (
        <Card>
          <ErrorState title="Couldn't load your results" description="Your browser blocked access to saved data. Private browsing can cause this." action={<Button onClick={reload}>Try again</Button>} />
        </Card>
      )}
      {state.status === 'ready' && (
        <div className="flex flex-col gap-6">
          <Hero exam={exam} latest={results[0]} />
          {results.length > 0 && <Dashboard exam={exam} results={results} target={state.target} />}
          {exam.about && (
            <Link to="/about" className={buttonClass('secondary', 'self-start')}>
              <Info size={16} strokeWidth={1.75} aria-hidden />
              About this exam
            </Link>
          )}
        </div>
      )}
    </AppShell>
  );
}

/** The score as shown in lists: a whole number when it is only an estimate. */
function shownScore(r: Result, exam: ExamConfig): string {
  const { score } = overall(r, exam);
  return scoreDoubt(r, exam) ? `~${formatScore(Math.round(score))}` : formatScore(score);
}

function Hero({ exam, latest }: { exam: ExamConfig; latest?: Result }) {
  const score = latest && overall(latest, exam);
  return (
    <div className="relative animate-rise overflow-hidden rounded-xl bg-surface shadow-e2 glass-edge">
      <Artwork className="absolute inset-0 size-full object-[72%_0] max-sm:h-64 max-sm:mask-fade-down sm:object-[80%_50%]" />
      <div className="relative p-3 pt-48 sm:flex sm:min-h-92 sm:max-w-md sm:items-center sm:p-6">
        <div className="relative flex w-full flex-col gap-5 rounded-lg p-6 glass-art glass-edge sm:p-8">
          <p className="flex items-center gap-2 text-sm text-text-muted">
            <Star size={14} className="fill-current text-accent" aria-hidden />
            {latest ? 'Latest result' : exam.name}
          </p>
          {latest && score ? (
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-normal">{latest.name}</h2>
              <p className="text-4xl font-light">
                {shownScore(latest, exam)} <span className="text-lg text-text-muted">/ {formatScore(score.max)}</span>
              </p>
              <p className="text-sm text-text-muted">
                {marksOnly(latest) ? `Marks only${isNormalised(latest, exam) ? ', normalised' : ''}` : `${formatPercent(score.accuracy)} accuracy · ${score.attempted} of ${score.total} attempted`}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <h2 className="text-3xl font-light">Your first report</h2>
              <p className="text-sm text-text-muted">Takes about a minute. No login, and your numbers never leave this browser.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {latest ? (
              <Link to={`/report/${latest.id}`} className={buttonClass('primary')}>
                Open report
              </Link>
            ) : (
              <>
                <Link to="/add" className={buttonClass('primary')}>
                  <Plus size={16} aria-hidden />
                  Add a result
                </Link>
                <Link to="/report/sample" className={buttonClass('secondary')}>
                  See a sample
                </Link>
                <Link to="/progress#data" className={buttonClass('ghost')}>
                  Restore a backup
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ exam, results, target }: { exam: ExamConfig; results: Result[]; target: number | null }) {
  const points = trend(results, exam);
  const topics = topicAreas(results, exam).filter((a) => a.lost > 0);
  return (
    <>
      <SectionTiles exam={exam} results={results} />
      {points.length > 1 && (
        <Block title="Your progress" note="Score as a share of full marks, across every result.">
          <Suspense fallback={<Skeleton className="h-60" />}>
            <TrendChart points={points} target={target && target / fullMarks(exam)} />
          </Suspense>
        </Block>
      )}
      {topics.length > 0 && (
        <Block title="What to study next" note={results.length > 1 ? 'The topics that cost you the most marks across all your results.' : 'The topics that cost you the most marks.'}>
          <ol className="grid gap-6 md:grid-cols-3">
            {topics.slice(0, 3).map((a) => (
              <li key={a.id} className="flex flex-col gap-1">
                <h3 className="text-base font-medium">{a.name}</h3>
                <p className="text-xs text-text-subtle">
                  {a.sectionName} · {formatMarks(a.lost)} marks lost
                </p>
                <p className="mt-1 text-sm text-text-muted">{a.topic?.tip}</p>
              </li>
            ))}
          </ol>
        </Block>
      )}
      <section aria-labelledby="results" className="mt-4 flex flex-col gap-4">
        <h2 id="results" className="text-lg font-normal">
          Your results
        </h2>
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {results.map((r) => (
              <ResultRow key={r.id} exam={exam} result={r} />
            ))}
          </ul>
        </Card>
      </section>
    </>
  );
}

/** One tile per section, with accuracy so far. The weakest glows gold: focus there. */
function SectionTiles({ exam, results }: { exam: ExamConfig; results: Result[] }) {
  const totals = sectionTotals(results, exam).filter((t) => t.score.attempted > 0);
  if (totals.length === 0) return null;
  const main = totals.filter((t) => !exam.sections.find((s) => s.id === t.sectionId)?.separate);
  const lowest = Math.min(...main.map((t) => t.score.accuracy));
  const focus = main.length > 1 && lowest < 1 ? main.find((t) => t.score.accuracy === lowest)?.sectionId : undefined;
  return (
    <Card className="flex animate-rise flex-col gap-5 p-4 sm:p-6">
      <h2 className="text-base font-normal">Accuracy by section</h2>
      <ul className="grid auto-cols-fr grid-flow-col gap-1 sm:gap-2">
        {exam.sections.map((s) => {
          const total = totals.find((t) => t.sectionId === s.id);
          const isFocus = s.id === focus;
          return (
            <li key={s.id} className="flex flex-col items-center gap-2 text-center">
              <span className={cn('relative flex size-14 items-center justify-center rounded-md shadow-e0 glass-edge sm:size-16', isFocus ? 'bg-accent-subtle text-accent' : 'bg-secondary text-text')}>
                <SectionIcon icon={s.icon} />
              </span>
              <span className="text-xs sm:text-sm">{s.shortName}</span>
              <span className={cn('text-xs', isFocus ? 'text-accent' : 'text-text-subtle')}>
                {total ? formatPercent(total.score.accuracy) : '–'}
                {isFocus && <span className="block font-medium">Focus</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ResultRow({ exam, result }: { exam: ExamConfig; result: Result }) {
  const score = overall(result, exam);
  return (
    <li>
      <Link to={`/report/${result.id}`} className="flex items-center gap-4 p-4 transition-colors duration-(--m-fast) hover:bg-surface-subtle sm:px-6">
        <Ring value={score.score / score.max} className="size-14">
          <span className="text-sm font-medium">{shownScore(result, exam)}</span>
        </Ring>
        <div className="min-w-0 flex-1 sm:w-60 sm:flex-none">
          <p className="truncate text-base">{result.name}</p>
          <p className="text-xs text-text-subtle">{[formatDay(result.date), result.kind === 'real' ? 'Real exam' : result.platform].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="hidden flex-1 sm:block">
          {!marksOnly(result) && <OutcomeBar counts={score} legend={false} />}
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
