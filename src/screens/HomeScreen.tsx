import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock, RotateCcw } from 'lucide-react';
import { exams } from '../config/exams';
import type { Session } from '../engine/types';
import { startAttempt } from '../lib/startAttempt';
import { formatClock } from '../lib/format';
import { listAttempts } from '../storage/db';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState } from '../components/ui/State';

/** Temporary home for phase 1: start or resume a test. Phase 2 replaces it. */
export function HomeScreen() {
  const navigate = useNavigate();
  const [inProgress, setInProgress] = useState<Session[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listAttempts().then((all) => setInProgress(all.filter((a) => a.status === 'in-progress')), () => {});
  }, []);

  async function start(examId: string) {
    setBusy(true);
    try {
      navigate(`/test/${await startAttempt(examId)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  if (error) return <ErrorState title="Couldn't start the test" description={error} />;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Mock tests</h1>
      {inProgress.map((a) => (
        <Card key={a.id} className="flex animate-scale-in items-center gap-4 p-4">
          <RotateCcw size={18} aria-hidden className="text-accent" />
          <div className="flex-1 text-sm">
            <p className="font-medium">Test in progress</p>
            <p className="flex items-center gap-1 text-text-muted tabular">
              <Clock size={12} aria-hidden /> {formatClock(a.sections[a.sectionIndex].remainingMs)} left in section {a.sectionIndex + 1}
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate(`/test/${a.id}`)}>
            Resume
          </Button>
        </Card>
      ))}
      {exams.map(({ config }) => (
        <Card key={config.id} className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-lg font-semibold">{config.name}</h2>
            <p className="text-sm text-text-muted">{config.description}</p>
          </div>
          <Button variant="primary" className="self-start" disabled={busy} onClick={() => start(config.id)}>
            Start test <ArrowRight size={16} aria-hidden />
          </Button>
        </Card>
      ))}
    </main>
  );
}
