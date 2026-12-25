import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CalendarDays, ChartNoAxesColumn, ListTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { findExam } from '../config/exams';
import { samples } from '../config/sample';
import { areas, diagnose, topicAreas, trend, type Area } from '../engine/insights';
import { countedSections, fullMarks, isNormalised, marksOnly, overall, rightRange, scoreDoubt, sectionLabel, withPattern } from '../engine/score';
import { OVERALL, type ExamConfig, type Result } from '../engine/types';
import { useCountUp } from '../hooks/useCountUp';
import { chooseExam, useExam } from '../hooks/useExam';
import { useResults } from '../hooks/useResults';
import { formatDay, formatMarks, formatMinutes, formatPercent, formatScore } from '../lib/format';
import { deleteResult } from '../storage/db';
import { Calls } from '../components/report/Calls';
import { SectionMinimums } from '../components/report/Cutoffs';
import { Order } from '../components/report/Order';
import { MarkFlow } from '../components/report/MarkFlow';
import { Gap, Guesses, WhatIf } from '../components/report/Plan';
import { Pace, Sections } from '../components/report/Sections';
import { TopicLosses, TopicMap } from '../components/report/Topics';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Dialog';
import { Ring } from '../components/ui/Ring';
import { Skeleton } from '../components/ui/Skeleton';
import { Stat } from '../components/ui/Stat';
import { EmptyState, ErrorState } from '../components/ui/State';

// Recharts is large, so it loads only when there is a trend to draw.
const TrendChart = lazy(() => import('../components/charts/TrendChart').then((m) => ({ default: m.TrendChart })));

export function ReportScreen() {
  const { id = '' } = useParams();
  const exam = useExam();
  const { state, reload, setTarget, setMinimum } = useResults();
  const result =
    id === 'sample' ? samples[exam.id] : state.status !== 'ready' ? undefined : id === 'latest' ? state.results[0] : state.all.find((r) => r.id === id);

  // A link can open a result of the other exam. The whole app follows it there.
  const other = result && result.examId !== exam.id && findExam(result.examId);
  useEffect(() => {
    if (other) chooseExam(other.id);
  }, [other]);

  if (state.status === 'loading' || other) {
    return (
      <AppShell>
        <Skeleton className="mb-8 h-20 max-w-md" />
        <div className="grid gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-72" />
        </div>
      </AppShell>
    );
  }
  if (state.status === 'error') {
    return (
      <AppShell>
        <ErrorState title="Couldn't open your results" description="Your browser blocked access to saved data." action={<Button onClick={reload}>Try again</Button>} />
      </AppShell>
    );
  }
  if (!result) {
    return (
      <AppShell>
        <EmptyState
          icon={<ChartNoAxesColumn size={22} aria-hidden />}
          title={id === 'latest' ? 'No results yet' : 'Report not found'}
          description={id === 'latest' ? 'Add your first result and your report will be here.' : "This result isn't saved in this browser."}
          action={
            <Link to="/add" className={buttonClass('primary')}>
              Add a result
            </Link>
          }
        />
      </AppShell>
    );
  }
  return (
    <Report key={`${exam.id}-${result.id}`} base={exam} result={result} all={state.results} target={state.target} onTarget={setTarget} minimums={state.minimums} onMinimum={setMinimum} />
  );
}

function Report({
  base,
  result,
  all,
  target,
  onTarget,
  minimums,
  onMinimum,
}: {
  base: ExamConfig;
  result: Result;
  all: Result[];
  target: number | null;
  onTarget: (t: number | null) => void;
  minimums: Record<string, number>;
  onMinimum: (sectionId: string, minimum: number | null) => void;
}) {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const sample = result.id === 'sample';
  // The paper as it was for this result, which may be an older pattern.
  const exam = withPattern(base, result.pattern);
  const score = overall(result, exam);
  const doubt = scoreDoubt(result, exam);
  const bare = marksOnly(result);
  const verdict = bare
    ? { title: 'Your marks, and nothing else', detail: `A scorecard shows your score and how safe each section is. It can't show accuracy, attempts, guessing, or which topics cost you marks.${isNormalised(result, exam) ? ' Its marks are normalised, so they can differ from what you worked out yourself.' : ''}${exam.skips ? ` If you left more than ${exam.skips.free} questions, your real total is a little lower.` : ''}` }
    : diagnose(result, exam);
  const guessed = result.sections.filter((s) => s.basis === 'attempts');
  const list = areas(result, exam);
  // Named topics come before mistakes nobody has named: only those can be studied.
  const unnamed = (a: Area) => !a.topic && !a.rightsKnown;
  const first = (exam.guided ? [...list.filter((a) => !unnamed(a)), ...list.filter(unnamed)] : list).slice(0, 3);
  const topics = topicAreas([result], exam);
  const points = sample ? [] : trend(all, base);
  const examMax = fullMarks(base);
  const onlyTotals = result.sections.some((s) => s.sectionId === OVERALL);
  const missing = bare ? [] : countedSections(result, exam).filter((s) => s.topics.length === 0);
  const final = doubt ? Math.round(score.score) : score.score;
  const shown = useCountUp(final);

  return (
    <AppShell examSwitch={sample}>
      {sample && (
        <Card className="mb-8 flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6">
          <p className="text-sm">This is a sample with made-up numbers.</p>
          <Link to="/add" className={buttonClass('primary')}>
            <Plus size={16} aria-hidden />
            Add your own
          </Link>
        </Card>
      )}
      <PageHeader
        kicker="Your report on"
        title={result.name}
        description={[formatDay(result.date), result.kind === 'real' ? 'Real exam' : result.platform, exam.name].filter((x) => x && x !== result.name).join(' · ')}
        actions={
          !sample && (
            <>
              <Link to={`/edit/${result.id}`} className={buttonClass('secondary')}>
                <Pencil size={16} aria-hidden />
                Edit
              </Link>
              <Button variant="ghost" icon={<Trash2 size={16} aria-hidden />} onClick={() => setConfirm(true)}>
                Delete
              </Button>
            </>
          )
        }
      />

      <div className="flex flex-col gap-6">
        <Card className="flex animate-rise flex-col gap-8 p-6 sm:p-8">
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <Ring value={shown / score.max} className="size-48">
              <p className="text-4xl font-light" aria-hidden>
                {doubt && <span className="block text-sm text-text-muted">about</span>}
                {formatScore(shown === final ? shown : Math.round(shown))}
              </p>
              <p className="text-sm text-text-muted" aria-hidden>
                out of {formatScore(score.max)}
              </p>
              <p className="sr-only">
                Score: {doubt && 'about '}{formatScore(final)} out of {formatScore(score.max)}
              </p>
            </Ring>
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-light sm:text-3xl">{verdict.title}</h2>
              <p className="max-w-xl text-base text-text-muted">{verdict.detail}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-6 border-t border-border pt-6 md:grid-cols-[repeat(auto-fit,minmax(calc(var(--spacing)*32),1fr))]">
            {!bare && <Stat label="Accuracy" value={formatPercent(score.accuracy)} note="of what you attempted" />}
            {!bare && <Stat label="Attempted" value={`${score.attempted}/${score.total}`} note={`${score.skipped} skipped`} />}
            {bare && <Stat label="Share of full marks" value={formatPercent(score.score / score.max)} />}
            {score.minutes !== null && <Stat label="Time used" value={formatMinutes(score.minutes)} />}
            {result.percentile !== null && <Stat label="Percentile" value={formatScore(result.percentile)} note={`better than ${formatScore(result.percentile)}% of test takers`} />}
            {result.rank !== null && <Stat label="Rank" value={result.rank.toLocaleString('en-IN')} note={result.takers !== null && `of ${result.takers.toLocaleString('en-IN')}`} />}
          </dl>
        </Card>

        {doubt && (
          <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
            <p className="min-w-0 flex-1 basis-60 text-sm text-text-muted">
              <span className="block text-base font-medium text-text">This score is an estimate</span>
              {exam.doubt?.source}: {exam.doubt?.what}. So with these right and wrong answers it could be anywhere from {formatScore(doubt.low)} to {formatScore(doubt.high)}. Add the marks from your result page to make it exact.
            </p>
            <Link to={`/edit/${result.id}`} className={buttonClass('secondary')}>
              Add marks
            </Link>
          </Card>
        )}

        {guessed.length > 0 && (
          <Card className="p-5 text-sm text-text-muted sm:p-6">
            <span className="block text-base font-medium text-text">Right and wrong are a best guess</span>
            Your marks and attempts fit more than one answer sheet:{' '}
            {guessed
              .map((s) => {
                const range = rightRange(s.sectionId, s.marks!, s.right + s.wrong, s.total, exam)!;
                return `${sectionLabel(s.sectionId, exam).shortName}, ${range.from} to ${range.to} right (we use ${s.right})`;
              })
              .join('; ')}
            . Your score is exact, but accuracy can be off.
          </Card>
        )}

        {list.length > 0 && !onlyTotals && (
          <section aria-labelledby="first" className="flex flex-col gap-4">
            <h2 id="first" className="text-xl font-normal">
              Work on these first
            </h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {first.map((a, i) => (
                <li key={a.id} className="relative flex flex-col gap-3 rounded-lg bg-surface p-5 shadow-e1 glass-edge">
                  <div className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent">{i + 1}</span>
                    <div>
                      <h3 className="text-base font-medium">{a.name}</h3>
                      {a.topic && <p className="text-xs text-text-subtle">{a.sectionName}</p>}
                    </div>
                  </div>
                  <p className="text-sm">
                    <span className="font-semibold">{formatMarks(a.lost)} marks</span> lost here
                  </p>
                  <p className="text-sm text-text-muted">{a.topic?.tip ?? [a.wrong && `${a.wrong} wrong`, a.skipped && `${a.skipped} skipped`].filter(Boolean).join(' and ')}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {missing.length > 0 && (
          <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle text-accent">
              <ListTree size={22} strokeWidth={1.5} aria-hidden />
            </span>
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="text-base font-medium">Want to know what to study?</h2>
              <p className="text-sm text-text-muted">
                {onlyTotals
                  ? 'Total marks can show how you took the test, but not which subjects or topics are weak. Add your section and topic numbers for that.'
                  : `Add topics for ${missing.length === countedSections(result, exam).length ? 'your sections' : 'the remaining sections'} to see your weak ones and how to prepare them.`}
              </p>
            </div>
            <Link to={`/edit/${result.id}`} className={buttonClass('primary')}>
              {onlyTotals ? 'Add sections' : 'Add topics'}
            </Link>
          </Card>
        )}

        {!sample && !onlyTotals && !bare && (
          <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle text-accent">
              <CalendarDays size={22} strokeWidth={1.5} aria-hidden />
            </span>
            <p className="min-w-0 flex-1 basis-60 text-sm text-text-muted">
              <span className="block text-base font-medium text-text">Turn this into a weekly plan</span>
              Topics in order of marks at stake, fitted to your hours and exam date.
            </p>
            <Link to="/plan" className={buttonClass('primary')}>
              Study plan
            </Link>
          </Card>
        )}

        {!bare && <MarkFlow score={score} exam={exam} />}
        <Gap score={score} exam={base} list={list} target={target} normalised={isNormalised(result, exam)} onTarget={onTarget} />
        {base.calls && <Calls result={result} exam={base} />}
        {base.sectionCutoffs && !onlyTotals && <SectionMinimums result={result} exam={base} minimums={minimums} onChange={onMinimum} />}
        {!onlyTotals && <Sections result={result} exam={exam} />}
        {exam.guided && !onlyTotals && !bare && <Order result={result} exam={exam} />}
        <Pace result={result} exam={exam} />
        <TopicLosses list={topics} exam={exam} />
        <TopicMap list={topics} />
        <WhatIf score={score} list={list} exam={exam} />
        {!bare && <Guesses result={result} exam={exam} />}
        {points.length > 1 && (
          <Block title="Your progress" note="Every result you've added, as a share of full marks, so tests of different lengths compare fairly.">
            <Suspense fallback={<Skeleton className="h-60" />}>
              <TrendChart points={points} target={target && target / examMax} />
            </Suspense>
          </Block>
        )}
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete this result?"
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Keep it</Button>
            <Button
              variant="danger"
              icon={<Trash2 size={16} aria-hidden />}
              onClick={async () => {
                await deleteResult(result.id);
                navigate('/');
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">{result.name} and its report will be removed from this browser. This can't be undone.</p>
      </Modal>
    </AppShell>
  );
}
