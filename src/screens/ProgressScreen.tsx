import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Download, Layers, TrendingDown, TrendingUp, Upload } from 'lucide-react';
import { exams } from '../config/exams';
import { makeBackup, readBackup } from '../engine/backup';
import { topicAreas, trend } from '../engine/insights';
import { movers, platforms, sectionLines } from '../engine/progress';
import { fullMarks } from '../engine/score';
import { today } from '../engine/draft';
import { chooseExam, useExam } from '../hooks/useExam';
import { useResults } from '../hooks/useResults';
import { download } from '../lib/download';
import { formatChange, formatPercent } from '../lib/format';
import { savePlan, saveResult, saveTarget } from '../storage/db';
import { Sparkline } from '../components/charts/Sparkline';
import { Block } from '../components/report/Block';
import { Compare, Insights } from '../components/report/Compare';
import { TopicLosses } from '../components/report/Topics';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Segmented } from '../components/ui/Segmented';
import { Skeleton } from '../components/ui/Skeleton';
import { Stat } from '../components/ui/Stat';
import { EmptyState, ErrorState } from '../components/ui/State';

const TrendChart = lazy(() => import('../components/charts/TrendChart').then((m) => ({ default: m.TrendChart })));

const SHOW = {
  percent: { title: 'Score', note: 'As a share of full marks, so tests of different lengths compare fairly. The dashed line is your target.' },
  accuracy: { title: 'Accuracy', note: 'How many of the questions you attempted were right.' },
  attempted: { title: 'Attempts', note: 'How many of the questions you attempted at all.' },
};

export function ProgressScreen() {
  const [show, setShow] = useState<keyof typeof SHOW>('percent');
  const exam = useExam();
  const { state, reload } = useResults();
  if (state.status === 'loading') {
    return (
      <AppShell>
        <Skeleton className="h-96" />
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
  const { results, target } = state;
  const points = trend(results, exam);
  const counted = points.flatMap((p) => p.accuracy ?? []);
  const max = fullMarks(exam);
  const lines = sectionLines(results, exam).filter((l) => l.points.length > 0);
  const moved = movers(results, exam);
  const sites = platforms(results, exam);
  const topics = topicAreas(results, exam);

  return (
    <AppShell examSwitch>
      <PageHeader kicker="Your progress in" title={exam.name} description={results.length ? `${results.length} result${results.length === 1 ? '' : 's'}` : undefined} actions={<Link to="/add-many" className={buttonClass('secondary')}><Layers size={16} strokeWidth={1.75} aria-hidden />Add several mocks</Link>} />
      <div className="flex flex-col gap-6">
        {results.length === 0 ? (
          <Card>
            <EmptyState
              icon={<TrendingUp size={22} aria-hidden />}
              title="Nothing to compare yet"
              description="Add a result after each mock and your progress builds up here. Have a backup? Restore it below."
              action={
                <Link to="/add" className={buttonClass('primary')}>
                  Add a result
                </Link>
              }
            />
          </Card>
        ) : (
          <>
            <Card className="p-6 sm:p-8">
              <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
                <Stat label="Results" value={results.length} />
                <Stat label="Best" value={formatPercent(Math.max(...points.map((p) => p.percent)))} note="of full marks" />
                <Stat label="Latest" value={formatPercent(points.at(-1)!.percent)} note={points.length > 1 ? `${formatChange(Math.round((points.at(-1)!.percent - points[0].percent) * 100))} points since your first` : undefined} />
                {counted.length > 0 && <Stat label="Average accuracy" value={formatPercent(counted.reduce((n, a) => n + a, 0) / counted.length)} />}
              </dl>
            </Card>
            <Insights results={results} exam={exam} />
            {points.length > 1 && (
              <Block title={`${SHOW[show].title} over time`} note={SHOW[show].note}>
                <Segmented label="Show in the graph" value={show} onChange={setShow} options={(['percent', 'accuracy', 'attempted'] as const).map((value) => ({ value, label: SHOW[value].title }))} />
                <Suspense fallback={<Skeleton className="h-60" />}>
                  <TrendChart points={points} target={target && target / max} show={show} />
                </Suspense>
              </Block>
            )}
            {points.length > 1 && <Compare results={results} exam={exam} />}
            {lines.length > 0 && (
              <Block title="Each section over time" note="Score as a share of the section's marks. The top line is full marks, the lower one zero.">
                <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {lines.map((l) => (
                    <li key={l.sectionId} className="flex flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-sm font-medium">{l.name}</h3>
                        <span className="shrink-0 text-sm">
                          {l.points.length > 1 && <span className="text-text-muted">{formatPercent(l.points[0].percent)} → </span>}
                          {formatPercent(l.points.at(-1)!.percent)}
                        </span>
                      </div>
                      <Sparkline label={l.name} values={l.points.map((p) => p.percent)} />
                    </li>
                  ))}
                </ul>
              </Block>
            )}
            {(moved.up.length > 0 || moved.down.length > 0) && (
              <Block title="What changed in your latest test" note="Topics where the share you got right moved a lot, compared with your earlier tests.">
                <div className="grid gap-6 sm:grid-cols-2">
                  {[
                    { list: moved.up, title: 'Getting better', Icon: TrendingUp, tone: 'text-success' },
                    { list: moved.down, title: 'Slipping', Icon: TrendingDown, tone: 'text-danger' },
                  ].map(({ list, title, Icon, tone }) => (
                    <section key={title} className="flex flex-col gap-2">
                      <h3 className="flex items-center gap-2 text-base font-medium">
                        <Icon size={18} aria-hidden className={tone} /> {title}
                      </h3>
                      {list.length === 0 ? (
                        <p className="text-sm text-text-muted">Nothing this time.</p>
                      ) : (
                        <ul className="divide-y divide-border">
                          {list.map((x) => (
                            <li key={x.topicId} className="flex justify-between gap-4 py-2 text-sm">
                              {x.name}
                              <span className="shrink-0 text-text-muted">
                                {formatPercent(x.before)} → <span className="text-text">{formatPercent(x.now)}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              </Block>
            )}
            <TopicLosses list={topics} exam={exam} title="Marks lost by topic, all tests" />
            {sites.length > 1 && (
              <Block title="By platform" note="Platforms differ in difficulty, so compare yourself on the same platform over time.">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-text-muted">
                    <tr>
                      <th scope="col" className="py-2 font-medium">Platform</th>
                      <th scope="col" className="py-2 text-right font-medium">Tests</th>
                      <th scope="col" className="py-2 text-right font-medium">Average</th>
                      <th scope="col" className="py-2 text-right font-medium">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border border-t border-border">
                    {sites.map((s) => (
                      <tr key={s.name}>
                        <td className="py-3">{s.name}</td>
                        <td className="py-3 text-right">{s.tests}</td>
                        <td className="py-3 text-right">{formatPercent(s.percent)}</td>
                        <td className="py-3 text-right">{s.accuracy === null ? '–' : formatPercent(s.accuracy)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Block>
            )}
          </>
        )}
        <YourData
          count={state.all.length}
          onBackup={() => makeBackup({ results: state.all, targets: state.targets, plans: Object.values(state.plans) }, new Date())}
          onRestored={(examIds) => {
            // Show what came back: move to its exam if the current one got nothing.
            if (examIds.length > 0 && !examIds.includes(exam.id)) chooseExam(examIds[0]);
            reload();
          }}
        />
      </div>
    </AppShell>
  );
}

function YourData({ count, onBackup, onRestored }: { count: number; onBackup: () => string; onRestored: (examIds: string[]) => void }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const input = useRef<HTMLInputElement>(null);
  return (
    <Block id="data" title="Your data" note="Everything is saved only in this browser. Clearing browser data, or changing phone, loses it. Keep a backup file somewhere safe. It holds all your exams.">
      <div className="flex flex-wrap gap-2">
        <Button icon={<Download size={16} aria-hidden />} disabled={count === 0} onClick={() => download(`mock-analysis-backup-${today()}.json`, onBackup(), 'application/json')}>
          Download backup
        </Button>
        <Button icon={<Upload size={16} aria-hidden />} onClick={() => input.current?.click()}>
          Restore from a file
        </Button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const r = readBackup(file.size > 20_000_000 ? '' : await file.text(), exams);
            if (!r.ok) return setMessage({ ok: false, text: r.error });
            for (const x of r.backup.results) await saveResult(x);
            for (const [key, value] of Object.entries(r.backup.targets)) await saveTarget(key, value);
            for (const p of r.backup.plans) await savePlan(p.examId, p);
            const from = exams.filter((x) => r.backup.results.some((y) => y.examId === x.id));
            onRestored(from.map((x) => x.id));
            const n = r.backup.results.length;
            setMessage({ ok: true, text: `Restored ${n} result${n === 1 ? '' : 's'}${from.length > 1 ? ` in ${from.map((x) => x.name).join(' and ')}` : ''}${r.skipped ? `. ${r.skipped} damaged one${r.skipped === 1 ? ' was' : 's were'} left out` : ''}.` });
          }}
        />
      </div>
      {message && (
        <p role="status" className={message.ok ? 'text-sm text-success' : 'text-sm text-danger'}>
          {message.text}
        </p>
      )}
      <p className="text-xs text-text-subtle">Restoring adds to what's here. A result already saved is replaced by its copy in the file.</p>
    </Block>
  );
}
