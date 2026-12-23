import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Clock, ExternalLink, Flag, Lightbulb, Minus, Sparkles, X } from 'lucide-react';
import { getExam } from '../config/exams';
import type { Question, Response, Session } from '../engine/types';
import { useAttempt } from '../hooks/useAttempts';
import { cn } from '../lib/cn';
import { formatDate, formatDuration } from '../lib/format';
import { reportQuestionUrl } from '../lib/github';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Badge } from '../components/ui/Badge';
import { buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Segmented } from '../components/ui/Segmented';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/State';

type Outcome = 'correct' | 'wrong' | 'skipped';
type Show = 'all' | Outcome | 'marked';

const LETTERS = 'ABCDEFGH';

interface Item {
  q: Question;
  r: Response;
  outcome: Outcome;
  sectionId: string;
  sectionName: string;
  number: number;
}

function items(s: Session): Item[] {
  return s.paper.sections.flatMap((sec) =>
    sec.questionIds.map((qid, i) => {
      const q = s.paper.questions[qid];
      const r = s.responses[qid];
      const outcome: Outcome = r.selected === null ? 'skipped' : r.selected === q.answer ? 'correct' : 'wrong';
      return { q, r, outcome, sectionId: sec.id, sectionName: sec.name, number: i + 1 };
    }),
  );
}

export function ReviewScreen() {
  const { attemptId = '' } = useParams();
  const state = useAttempt(attemptId);
  const [params, setParams] = useSearchParams();

  if (state.status === 'loading') {
    return (
      <AppShell width="narrow">
        <Skeleton className="mb-8 h-10 w-56" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </AppShell>
    );
  }
  if (state.status === 'error' || !state.data || state.data.status !== 'submitted') {
    return (
      <AppShell width="narrow">
        <ErrorState
          title="Nothing to review"
          description="This attempt isn't saved in this browser, or it hasn't been submitted yet."
          action={<Link to="/" className={buttonClass('secondary')}>Go to home</Link>}
        />
      </AppShell>
    );
  }

  const session = state.data;
  const examName = getExam(session.examId)?.config.name ?? session.examId;
  const short = (id: string, name: string) =>
    getExam(session.examId)?.config.sections.find((s) => s.id === id)?.shortName ?? name;
  const all = items(session);
  const show = (params.get('show') as Show) || 'all';
  const section = params.get('section') || 'all';

  const set = (key: string, value: string) =>
    setParams(
      (p) => {
        if (value === 'all') p.delete(key);
        else p.set(key, value);
        return p;
      },
      { replace: true },
    );

  const inSection = all.filter((it) => section === 'all' || it.sectionId === section);
  const matches = (it: Item, f: Show) => f === 'all' || (f === 'marked' ? it.r.marked : it.outcome === f);
  const visible = inSection.filter((it) => matches(it, show));
  const count = (f: Show) => inSection.filter((it) => matches(it, f)).length;

  return (
    <AppShell width="narrow">
      <PageHeader
        kicker="Look back at"
        title="Your answers"
        description={`${examName} · ${formatDate(session.submittedAt ?? session.createdAt)}`}
        actions={
          <Link to={`/result/${session.id}`} className={buttonClass('ghost')}>
            <ArrowLeft size={16} aria-hidden />
            Result
          </Link>
        }
      />

      <div className="mb-2">
        <Segmented
          label="Section"
          value={section}
          onChange={(v) => set('section', v)}
          options={[
            { value: 'all', label: 'All sections' },
            ...session.paper.sections.map((s) => ({ value: s.id, label: short(s.id, s.name) })),
          ]}
        />
      </div>
      <div className="sticky top-20 z-10 mb-6 rounded-full glass-float glass-edge shadow-e2">
        <Segmented<Show>
          label="Show"
          value={show}
          onChange={(v) => set('show', v)}
          options={[
            { value: 'all', label: 'All', count: count('all') },
            { value: 'wrong', label: 'Wrong', count: count('wrong') },
            { value: 'skipped', label: 'Skipped', count: count('skipped') },
            { value: 'correct', label: 'Correct', count: count('correct') },
            { value: 'marked', label: 'Marked', count: count('marked') },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            title={show === 'wrong' ? 'No wrong answers here' : 'Nothing matches this filter'}
            description={show === 'wrong' ? 'Nice work. Try another filter to look at the rest.' : 'Try another filter.'}
          />
        </Card>
      ) : (
        <ol className="flex flex-col gap-4">
          {visible.map((it, i) => (
            <ReviewCard key={it.q.id} item={it} examName={examName} delay={Math.min(i, 6) * 50} />
          ))}
        </ol>
      )}
    </AppShell>
  );
}

const OUTCOME_BADGE = {
  correct: { tone: 'success', label: 'Correct', Icon: Check },
  wrong: { tone: 'danger', label: 'Wrong', Icon: X },
  skipped: { tone: 'neutral', label: 'Skipped', Icon: Minus },
} as const;

function ReviewCard({ item, examName, delay }: { item: Item; examName: string; delay: number }) {
  const { q, r, outcome } = item;
  const badge = OUTCOME_BADGE[outcome];
  return (
    <li className="animate-rise" style={{ animationDelay: `${delay}ms` }}>
      <Card className="flex flex-col gap-5 p-6">
        <header className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-medium text-text-muted">
            <span className="text-text">Q{item.number}</span> · {item.sectionName}
          </h2>
          <Badge tone={badge.tone} icon={<badge.Icon size={12} strokeWidth={3} aria-hidden />}>
            {badge.label}
          </Badge>
          {r.marked && (
            <Badge tone="accent" icon={<Flag size={12} aria-hidden />}>
              Marked
            </Badge>
          )}
        </header>

        <p className="text-base leading-relaxed font-medium whitespace-pre-line">{q.question}</p>

        <ul className="flex flex-col gap-2">
          {q.options.map((opt, i) => {
            const isAnswer = i === q.answer;
            const isPick = i === r.selected;
            return (
              <li
                key={i}
                className={cn(
                  'flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm',
                  isAnswer && 'border-success bg-success-subtle',
                  isPick && !isAnswer && 'border-danger bg-danger-subtle',
                  !isAnswer && !isPick && 'border-border',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                    isAnswer ? 'bg-success text-on-status' : isPick ? 'bg-danger text-on-status' : 'border border-border-strong text-text-muted',
                  )}
                >
                  {isAnswer ? <Check size={14} strokeWidth={3} /> : isPick ? <X size={14} strokeWidth={3} /> : LETTERS[i]}
                </span>
                <span className="flex-1">{opt}</span>
                <span className="flex flex-wrap justify-end gap-1 text-xs font-medium">
                  {isPick && <span className={isAnswer ? 'text-success' : 'text-danger'}>Your answer</span>}
                  {isPick && isAnswer && <span className="text-success">·</span>}
                  {isAnswer && <span className="text-success">Correct answer</span>}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex gap-3 rounded-md bg-surface-subtle p-4 text-sm">
          <Lightbulb size={16} aria-hidden className="mt-0.5 shrink-0 text-accent" />
          <p className="text-text-muted">
            <span className="sr-only">Explanation: </span>
            {q.explanation}
          </p>
        </div>

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-text-subtle">
          <span>{q.topic}</span>
          <span className="capitalize">{q.difficulty}</span>
          <span className="flex items-center gap-1 tabular">
            <Clock size={12} aria-hidden />
            {formatDuration(r.timeMs)}
          </span>
          {q.source === 'AI-generated' ? (
            <span className="flex items-center gap-1">
              <Sparkles size={12} aria-hidden />
              AI-generated
            </span>
          ) : (
            <span>{q.source}</span>
          )}
          <a
            href={reportQuestionUrl(q, examName)}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex min-h-touch items-center gap-1 rounded-full px-3 font-medium text-text-muted hover:bg-surface-subtle hover:text-text"
          >
            Report wrong question
            <ExternalLink size={12} aria-hidden />
            <span className="sr-only">(opens GitHub in a new tab)</span>
          </a>
        </footer>
      </Card>
    </li>
  );
}
