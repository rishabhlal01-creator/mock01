import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowRight, Check, Info, Minus, X } from 'lucide-react';
import { getExam } from '../config/exams';
import { useAttempts } from '../hooks/useAttempts';
import { useExamCounts } from '../hooks/useExamCounts';
import { formatScore } from '../lib/format';
import { startAttempt } from '../lib/startAttempt';
import { PaletteLegend } from '../components/test/Palette';
import { Artwork } from '../components/ui/Artwork';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Kbd } from '../components/ui/Kbd';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/State';

const RULES = [
  'Each section has its own timer. When it reaches zero, the section locks and the next one starts.',
  "You can finish a section early, but you can't go back to it, and its unused time is lost.",
  'Picking an option is not enough: press Save & Next, or Mark for Review & Next, to save your answer.',
  'Questions you answer and also mark for review are scored.',
  'Your progress saves automatically. If you close the page, the timer pauses until you come back.',
];

export function InstructionsScreen() {
  const { examId = '' } = useParams();
  const exam = getExam(examId);
  const navigate = useNavigate();
  const counts = useExamCounts(exam);
  const { state } = useAttempts(examId);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!exam) {
    return (
      <AppShell>
        <EmptyState
          title="Exam not found"
          action={
            <Link to="/" className="text-sm font-medium text-accent hover:underline">
              Go to home
            </Link>
          }
        />
      </AppShell>
    );
  }
  const { config } = exam;
  const inProgress = state.status === 'ready' ? state.data.find((a) => a.status === 'in-progress') : undefined;
  const totalMinutes = config.sections.reduce((n, s) => n + s.durationMinutes, 0);
  const sampleSmaller = counts?.some((c, i) => c < config.sections[i].questionCount);

  async function start() {
    setStarting(true);
    try {
      navigate(`/test/${await startAttempt(config.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStarting(false);
    }
  }

  return (
    <AppShell width="narrow" dock={false}>
      <div className="relative mb-8 h-52 overflow-hidden rounded-xl shadow-e2 glass-edge sm:h-72">
        <Artwork className="size-full object-[60%_45%] sm:object-[75%_50%]" />
      </div>
      <PageHeader
        kicker="Before you begin"
        title={config.name}
        description="Read this once. The test starts as soon as you press Start."
      />

      {error && (
        <Card className="mb-6">
          <ErrorState
            title="Couldn't start the test"
            description={<span className="whitespace-pre-line">{error}</span>}
          />
        </Card>
      )}

      <div className="flex flex-col gap-6">
        {sampleSmaller && (
          <p className="flex animate-rise items-start gap-3 rounded-md bg-accent-subtle p-4 text-sm text-text">
            <Info size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
            <span>
              This is a sample set of {counts?.reduce((a, b) => a + b, 0)} questions. The full pattern has{' '}
              {config.sections.reduce((n, s) => n + s.questionCount, 0)}. Section timers are the same as in the full
              test.
            </span>
          </p>
        )}

        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <caption className="px-6 pt-6 pb-2 text-left text-lg font-normal">Pattern</caption>
            <thead>
              <tr className="text-left text-xs text-text-muted">
                <th scope="col" className="px-6 py-2 font-medium">
                  Section
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  Questions
                </th>
                <th scope="col" className="px-6 py-2 text-right font-medium">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-y border-border">
              {config.sections.map((s, i) => (
                <tr key={s.id}>
                  <td className="px-6 py-3">
                    <span className="mr-2 text-text-subtle tabular">{i + 1}</span>
                    {s.name}
                  </td>
                  <td className="px-2 py-3 text-right tabular">
                    {counts ? counts[i] : <Skeleton className="ml-auto h-4 w-6" />}
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap tabular">{s.durationMinutes} min</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold">
                <td className="px-6 py-3">Total</td>
                <td className="px-2 py-3 text-right tabular">{counts?.reduce((a, b) => a + b, 0)}</td>
                <td className="px-6 py-3 text-right whitespace-nowrap tabular">{totalMinutes} min</td>
              </tr>
            </tfoot>
          </table>
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-normal">Marking</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {[
              {
                label: 'Correct',
                value: `+${config.marking.correct}`,
                Icon: Check,
                tone: 'bg-success-subtle text-success',
              },
              {
                label: 'Wrong',
                value: formatScore(config.marking.wrong),
                Icon: X,
                tone: 'bg-danger-subtle text-danger',
              },
              {
                label: 'Not answered',
                value: formatScore(config.marking.unattempted),
                Icon: Minus,
                tone: 'bg-surface-subtle text-text-muted',
              },
            ].map(({ label, value, Icon, tone }) => (
              <li key={label} className="flex items-center gap-3 rounded-md border border-border p-3">
                <span className={`flex size-8 items-center justify-center rounded-full ${tone}`}>
                  <Icon size={16} strokeWidth={2.5} aria-hidden />
                </span>
                <span className="flex-1 text-sm text-text-muted">{label}</span>
                <span className="text-base font-semibold tabular">{value}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-normal">How the test works</h2>
          <ul className="flex flex-col gap-3">
            {RULES.map((r) => (
              <li key={r} className="flex gap-3 text-sm text-text-muted">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-solid" />
                {r}
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-lg font-normal">Question palette</h2>
            <PaletteLegend />
          </Card>
          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-lg font-normal">Keyboard</h2>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm text-text-muted">
              {[
                [['1–4'], 'Choose an option'],
                [['Enter'], 'Save & next'],
                [['M'], 'Mark for review & next'],
                [['C'], 'Clear answer'],
                [['?'], 'All shortcuts'],
              ].map(([keys, label]) => (
                <div key={label as string} className="contents">
                  <dt className="flex gap-1">
                    {(keys as string[]).map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </dt>
                  <dd>{label as string}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <div className="max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-4 max-sm:px-4 max-sm:pt-8 max-sm:pb-3 max-sm:fade-bottom">
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2 max-sm:relative max-sm:rounded-full max-sm:p-2 max-sm:shadow-e2 max-sm:glass-float max-sm:glass-edge max-sm:*:flex-1">
            {inProgress && <Button onClick={() => navigate(`/test/${inProgress.id}`)}>Resume unfinished test</Button>}
            <Button variant="primary" onClick={start} disabled={starting || !counts} className="px-6">
              {starting ? 'Starting…' : inProgress ? 'Start a new test' : 'Start test'}
              <ArrowRight size={16} aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
