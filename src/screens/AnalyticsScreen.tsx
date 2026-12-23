import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ChartNoAxesColumn, Lightbulb, TrendingUp } from 'lucide-react';
import { getExam } from '../config/exams';
import { sectionStats, topicStats, trend, weakestTopics, type TopicStat } from '../engine/analytics';
import { useAttempts } from '../hooks/useAttempts';
import { formatDuration, formatPercent, formatScore } from '../lib/format';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Meter } from '../components/ui/Bars';
import { buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Segmented } from '../components/ui/Segmented';
import { Skeleton } from '../components/ui/Skeleton';
import { Stat } from '../components/ui/Stat';
import { EmptyState, ErrorState } from '../components/ui/State';

// Recharts is large, so the chart loads only when this screen needs it.
const TrendChart = lazy(() => import('../components/charts/TrendChart').then((m) => ({ default: m.TrendChart })));

type Scope = 'all' | 'latest';

export function AnalyticsScreen() {
  const { examId = '' } = useParams();
  const [params] = useSearchParams();
  const exam = getExam(examId);
  const { state, reload } = useAttempts(examId);
  const [scope, setScope] = useState<Scope>('all');
  const [topicSection, setTopicSection] = useState(params.get('section') ?? 'all');

  const jumpToTopics = state.status === 'ready' && params.has('section');
  useEffect(() => {
    if (jumpToTopics) document.getElementById('topics')?.scrollIntoView?.();
  }, [jumpToTopics]);

  if (!exam) {
    return (
      <AppShell>
        <EmptyState title="Exam not found" action={<Link to="/" className={buttonClass('secondary')}>Go to home</Link>} />
      </AppShell>
    );
  }
  const { config, practiceTips } = exam;

  if (state.status === 'loading') {
    return (
      <AppShell>
        <Skeleton className="mb-8 h-10 w-48" />
        <div className="grid gap-6">
          <Skeleton className="h-24" />
          <Skeleton className="h-48" />
          <Skeleton className="h-72" />
        </div>
      </AppShell>
    );
  }
  if (state.status === 'error') {
    return (
      <AppShell>
        <ErrorState
          title="Couldn't load your attempts"
          description="Your browser blocked access to saved data. Private browsing can cause this."
          action={<button className={buttonClass('secondary')} onClick={reload}>Try again</button>}
        />
      </AppShell>
    );
  }

  const submitted = state.data.filter((a) => a.status === 'submitted');
  if (submitted.length === 0) {
    return (
      <AppShell>
        <PageHeader kicker="Your progress in" title={config.name} />
        <Card>
          <EmptyState
            icon={<ChartNoAxesColumn size={22} aria-hidden />}
            title="No results yet"
            description="Finish a test to see your scores, your weakest topics and what to practise."
            action={<Link to={`/exam/${config.id}`} className={buttonClass('primary')}>Take a test</Link>}
          />
        </Card>
      </AppShell>
    );
  }

  const inScope = scope === 'latest' ? submitted.slice(0, 1) : submitted;
  const topics = topicStats(inScope);
  const weak = weakestTopics(topics);
  const sections = sectionStats(inScope, config.marking);
  const points = trend(submitted, config.marking);
  const scored = trend(inScope, config.marking);
  const mean = (f: (p: (typeof scored)[number]) => number) => scored.reduce((n, p) => n + f(p), 0) / scored.length;
  // Raw scores only compare when every test had the same maximum; otherwise use percentages.
  const sameMax = scored.every((p) => p.maxScore === scored[0].maxScore);
  const best = scored.reduce((b, p) => (p.percent > b.percent ? p : b), scored[0]);
  const totals = sections.reduce((t, s) => ({ c: t.c + s.correct, a: t.a + s.correct + s.wrong }), { c: 0, a: 0 });

  const topicRows = topics
    .filter((t) => topicSection === 'all' || t.sectionId === topicSection)
    .sort((a, b) => a.mastery - b.mastery || b.wrong - a.wrong);

  return (
    <AppShell>
      <PageHeader
        kicker="Your progress in"
        title={config.name}
        description={`${submitted.length} test${submitted.length === 1 ? '' : 's'} taken`}
        actions={
          submitted.length > 1 && (
            <Segmented<Scope>
              label="Show results from"
              value={scope}
              onChange={setScope}
              options={[
                { value: 'all', label: 'All tests' },
                { value: 'latest', label: 'Latest test' },
              ]}
            />
          )
        }
      />

      <div className="flex flex-col gap-6">
        <Card className="animate-rise p-6 sm:p-8">
          <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <Stat label={scope === 'all' ? 'Average score' : 'Score'} value={sameMax ? formatScore(mean((p) => p.score)) : formatPercent(mean((p) => p.percent))}
              note={sameMax ? `out of ${scored[0].maxScore}` : 'of maximum marks'}
            />
            <Stat label="Best score" value={formatScore(best.score)} note={`out of ${best.maxScore} (${formatPercent(best.percent)})`} />
            <Stat label="Accuracy" value={formatPercent(totals.a ? totals.c / totals.a : 0)} note="of answered questions" />
            <Stat label="Questions seen" value={topics.reduce((n, t) => n + t.total, 0)} note={`across ${topics.length} topics`} />
          </dl>
        </Card>

        <section aria-labelledby="study-next" className="flex animate-rise flex-col gap-4" style={{ animationDelay: '60ms' }}>
          <h2 id="study-next" className="flex items-center gap-2 text-lg font-normal">
            <Lightbulb size={18} aria-hidden className="text-accent" />
            Study next: your weakest topics
          </h2>
          {weak.length === 0 ? (
            <Card className="p-6 text-sm text-text-muted">No weak topics: every question was answered correctly.</Card>
          ) : (
            <ol className="grid gap-4 md:grid-cols-3">
              {weak.map((t, i) => (
                <WeakTopic key={t.sectionId + t.topic} topic={t} rank={i + 1} tip={practiceTips[t.topic]} />
              ))}
            </ol>
          )}
        </section>

        <Card className="flex animate-rise flex-col gap-4 p-6 sm:p-8" style={{ animationDelay: '120ms' }}>
          <h2 className="flex items-center gap-2 text-lg font-normal">
            <TrendingUp size={18} aria-hidden className="text-accent" />
            Score trend
          </h2>
          {points.length < 2 ? (
            <p className="text-sm text-text-muted">Take one more test to see how your score changes over time.</p>
          ) : (
            <Suspense fallback={<Skeleton className="h-60" />}>
              <TrendChart points={points} />
            </Suspense>
          )}
        </Card>

        <Card className="animate-rise overflow-hidden" style={{ animationDelay: '180ms' }}>
          <h2 className="px-6 pt-6 text-lg font-normal sm:px-8">By section</h2>
          <HeaderRow labels={['Section', 'Accuracy', 'Time / question', 'Score']} />
          <ul className="divide-y divide-border">
            {sections.map((s) => (
              <li key={s.id} className={ROW}>
                <p className="text-sm font-medium">{s.name}</p>
                <AccuracyCell value={s.accuracy} label={`${s.name} accuracy`} />
                <TimeCell ms={s.avgTimeMs} />
                <p className="text-right text-sm font-semibold tabular max-sm:col-start-2 max-sm:row-start-1">
                  {formatScore(s.score)} <span className="font-normal text-text-subtle">/ {s.maxScore}</span>
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card id="topics" className="scroll-mt-24 animate-rise overflow-hidden" style={{ animationDelay: '240ms' }}>
          <div className="flex flex-col gap-4 px-6 pt-6 sm:px-8">
            <h2 className="text-lg font-normal">By topic</h2>
            <Segmented
              label="Section"
              value={topicSection}
              onChange={setTopicSection}
              options={[{ value: 'all', label: 'All' }, ...config.sections.map((s) => ({ value: s.id, label: s.shortName }))]}
            />
          </div>
          <HeaderRow labels={['Topic', 'Accuracy', 'Time / question', 'Correct']} />
          <ul className="divide-y divide-border">
            {topicRows.map((t) => (
              <li key={t.sectionId + t.topic} className={ROW}>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t.topic}</p>
                  <p className="truncate text-xs text-text-subtle">{t.sectionName}</p>
                </div>
                <AccuracyCell value={t.accuracy} label={`${t.topic} accuracy`} attempted={t.correct + t.wrong} />
                <TimeCell ms={t.avgTimeMs} />
                <p className="text-right text-sm font-semibold tabular max-sm:col-start-2 max-sm:row-start-1">
                  {t.correct} <span className="font-normal text-text-subtle">/ {t.total}</span>
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}

const ROW =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-6 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-6 sm:px-8';

function TimeCell({ ms }: { ms: number }) {
  return (
    <p className="text-right text-sm text-text-muted tabular">
      {formatDuration(ms)}
      <span className="sm:hidden"> each</span>
    </p>
  );
}

function HeaderRow({ labels }: { labels: string[] }) {
  return (
    <div aria-hidden className={`${ROW} max-sm:hidden pt-4 pb-2 text-xs font-medium text-text-muted`}>
      {labels.map((l, i) => (
        <span key={l} className={i >= 2 ? 'text-right' : undefined}>
          {l}
        </span>
      ))}
    </div>
  );
}

function AccuracyCell({ value, label, attempted }: { value: number; label: string; attempted?: number }) {
  if (attempted === 0) return <p className="text-sm text-text-subtle">Not attempted</p>;
  return (
    <div className="flex items-center gap-3">
      <Meter value={value} label={label} className="flex-1" />
      <span className="w-10 text-right text-sm tabular">{formatPercent(value)}</span>
    </div>
  );
}

function WeakTopic({ topic, rank, tip }: { topic: TopicStat; rank: number; tip?: string }) {
  return (
    <li className="flex flex-col gap-3 relative rounded-lg bg-surface p-5 shadow-e1 glass-edge">
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent">
          {rank}
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{topic.topic}</h3>
          <p className="truncate text-xs text-text-subtle">{topic.sectionName}</p>
        </div>
      </div>
      <Meter value={topic.mastery} label={`${topic.topic}: ${topic.correct} of ${topic.total} correct`} />
      <p className="text-xs text-text-muted tabular">
        {topic.correct} of {topic.total} correct · {topic.wrong} wrong · {topic.skipped} skipped
      </p>
      <p className="text-sm text-text-muted">{tip ?? 'Revise the basics, then practise timed questions on this topic.'}</p>
    </li>
  );
}
