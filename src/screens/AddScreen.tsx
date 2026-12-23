import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowRight, ClipboardPaste, FileSpreadsheet, ListChecks, TriangleAlert } from 'lucide-react';
import { exam } from '../config/exams';
import { draftFrom, emptyDraft, readDraft, today, type Draft, type SectionDraft } from '../engine/draft';
import { minutesAllowed, overall } from '../engine/score';
import { OVERALL, type Result } from '../engine/types';
import { useResults } from '../hooks/useResults';
import { formatScore } from '../lib/format';
import { isPersistent, saveResult } from '../storage/db';
import { Field, NumberField } from '../components/form/Fields';
import { TopicsEditor } from '../components/form/TopicsEditor';
import { AnswersImport, SheetImport, TextImport, type Source } from '../components/import/Importers';
import { fillDraft, type Imported } from '../importers/types';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button, buttonClass } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/State';

/** What was typed but not saved yet, so a refresh loses nothing. */
const KEPT = 'unsaved-result';
function kept(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as Draft | null;
    return d && { ...emptyDraft(exam), ...d };
  } catch {
    return null;
  }
}
function keep(d: Draft | null) {
  try {
    if (d) localStorage.setItem(KEPT, JSON.stringify(d));
    else localStorage.removeItem(KEPT);
  } catch {
    /* storage may be blocked; the form still works */
  }
}

export function AddScreen() {
  const { id } = useParams();
  const { state } = useResults();
  if (!id) return <Form key="new" />;
  if (state.status === 'loading') {
    return (
      <AppShell width="narrow" dock={false}>
        <Skeleton className="h-96" />
      </AppShell>
    );
  }
  const existing = state.status === 'ready' ? state.results.find((r) => r.id === id) : undefined;
  if (!existing) {
    return (
      <AppShell>
        <ErrorState
          title="Result not found"
          description="This result isn't saved in this browser."
          action={
            <Link to="/" className={buttonClass('secondary')}>
              Go to home
            </Link>
          }
        />
      </AppShell>
    );
  }
  return <Form key={id} existing={existing} />;
}

function Form({ existing }: { existing?: Result }) {
  const navigate = useNavigate();
  const [restored] = useState(() => (existing ? null : kept()));
  const [draft, setDraft] = useState<Draft>(() => (existing ? draftFrom(existing, exam) : (restored ?? emptyDraft(exam))));
  const [showRestored, setShowRestored] = useState(restored !== null);
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saves, setSaves] = useState(true);
  const page = useRef<HTMLDivElement>(null);
  const [importing, setImporting] = useState<Source | null>(null);
  const [filled, setFilled] = useState<{ source: Source; notes: string[] } | null>(null);

  useEffect(() => void isPersistent().then(setSaves), []);

  const { errors, sections, fields } = useMemo(() => readDraft(draft, exam), [draft]);
  // Before the first try, show only problems with something already typed, never "needed".
  const shown = Object.fromEntries(Object.entries(errors).filter(([k, v]) => tried || !(v.startsWith('Needed') || v.startsWith('How many') || k === 'sections')));

  const change = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (!existing) keep(next);
  };
  const changeSection = (id: string, patch: Partial<SectionDraft>) =>
    change({ sections: { ...draft.sections, [id]: { ...draft.sections[id], ...patch } } });

  const fill = (data: Imported, source: Source) => {
    change(fillDraft(draft, data, exam));
    setFilled({ source, notes: data.notes });
    setImporting(null);
    setTried(false);
    requestAnimationFrame(() => document.getElementById('numbers')?.scrollIntoView?.({ block: 'start' }));
  };

  async function submit() {
    setTried(true);
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() => {
        const first = page.current?.querySelector<HTMLElement>('[aria-invalid=true], [role=alert]');
        first?.scrollIntoView?.({ block: 'center' });
        first?.focus({ preventScroll: true });
      });
      return;
    }
    const result: Result = { id: existing?.id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? Date.now(), ...fields, sections };
    try {
      await saveResult(result);
      keep(null);
      navigate(`/report/${result.id}`, { replace: Boolean(existing) });
    } catch {
      setFailed(true);
    }
  }

  const ids = draft.scope === 'overall' ? [OVERALL] : exam.sections.map((s) => s.id);
  const withTopics = draft.scope === 'sections' ? sections.filter((s) => s.right + s.wrong <= s.total) : [];
  const score = overall({ sections }, exam.marking);

  return (
    <AppShell width="narrow" dock={false}>
      <PageHeader kicker={existing ? 'Edit your' : 'Add your'} title={`${exam.name} result`} description="From any mock platform, or the real exam. It takes about a minute." />

      <form
        noValidate
        onSubmit={(e) => e.preventDefault()}
        // Saving hangs off the button and the Enter key, not the submit event:
        // sandboxed frames block form submission without any error.
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.target as HTMLElement).matches('input')) {
            e.preventDefault();
            void submit();
          }
        }}
      >
        <div ref={page} className="flex flex-col gap-6">
          {!saves && (
            <p role="status" className="flex items-start gap-3 rounded-md bg-warning-subtle p-4 text-sm text-warning">
              <TriangleAlert size={18} aria-hidden className="shrink-0" />
              This browser isn't saving data. You can still see a report, but it will be gone after a refresh.
            </p>
          )}
          {showRestored && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-accent-subtle py-2 pr-2 pl-4 text-sm">
              We kept what you typed last time.
              <Button
                variant="ghost"
                onClick={() => {
                  setDraft(emptyDraft(exam));
                  keep(null);
                  setShowRestored(false);
                }}
              >
                Start fresh
              </Button>
            </div>
          )}

          <Block title="The test">
            <Segmented
              label="What kind of test was it?"
              value={draft.kind}
              onChange={(kind) => change({ kind })}
              options={[
                { value: 'mock', label: 'Mock test' },
                { value: 'real', label: 'Real exam' },
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {draft.kind === 'mock' && (
                <Field label="Platform (optional)" placeholder="Where you took it" value={draft.platform} onChange={(platform) => change({ platform })} maxLength={40} />
              )}
              <Field label="Name (optional)" placeholder={draft.kind === 'mock' ? 'Such as Full mock 12' : 'Such as Shift 2'} value={draft.name} onChange={(name) => change({ name })} maxLength={60} />
              <Field label="Date" type="date" max={today()} value={draft.date} error={shown.date} onChange={(date) => change({ date })} />
            </div>
            {draft.kind === 'real' && <p className="text-sm text-text-muted">Use your raw marks from the answer key. Normalised marks can be different.</p>}
          </Block>

          <Block title="Fill in faster (optional)" note="Bring in your numbers, then check them below before saving.">
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ['text', 'Paste result page', ClipboardPaste],
                  ['answers', 'Mark my answers', ListChecks],
                  ['sheet', 'From a spreadsheet', FileSpreadsheet],
                ] as const
              ).map(([source, label, Icon]) => (
                <Button key={source} icon={<Icon size={16} aria-hidden />} onClick={() => setImporting(source)} className="justify-start">
                  {label}
                </Button>
              ))}
            </div>
          </Block>

          <Block id="numbers" title="Your numbers" note="Copy them from your result page. Leave a section blank if it wasn't in the test.">
            {filled && (
              <div role="status" className="flex flex-col gap-1 rounded-md bg-accent-subtle p-4 text-sm">
                <p className="font-medium">
                  Filled from {filled.source === 'text' ? 'your result page' : filled.source === 'answers' ? 'your answers' : 'your spreadsheet'}. Check the numbers before you save.
                </p>
                {filled.notes.map((n) => (
                  <p key={n}>{n}.</p>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Segmented
                label="How detailed is your result?"
                value={draft.scope}
                onChange={(scope) => change({ scope })}
                options={[
                  { value: 'sections', label: 'By section' },
                  { value: 'overall', label: 'Totals only' },
                ]}
              />
              <Segmented
                label="Which numbers do you have?"
                value={draft.method}
                onChange={(method) => change({ method })}
                options={[
                  { value: 'counts', label: 'Right and wrong' },
                  { value: 'marks', label: 'Marks' },
                ]}
              />
            </div>
            {shown.sections && (
              <p role="alert" tabIndex={-1} className="rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
                {shown.sections}.
              </p>
            )}
            <div className="flex flex-col divide-y divide-border">
              {ids.map((id) => {
                const s = draft.sections[id];
                const field = (key: keyof SectionDraft, label: string, placeholder = '') => (
                  <NumberField label={label} placeholder={placeholder} value={s[key]} error={shown[`${id}.${key}`]} onChange={(v) => changeSection(id, { [key]: v })} />
                );
                return (
                  <fieldset key={id} className="min-w-0 py-5 first:pt-0 last:pb-0">
                    <legend className="float-left mb-3 w-full text-base font-medium">{id === OVERALL ? 'Whole test' : exam.sections.find((x) => x.id === id)!.name}</legend>
                    <div className="clear-both grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {draft.method === 'counts' ? (
                        <>
                          {field('right', 'Right')}
                          {field('wrong', 'Wrong')}
                        </>
                      ) : (
                        <>
                          {field('marks', 'Marks')}
                          {field('attempted', 'Attempted')}
                        </>
                      )}
                      {field('minutes', 'Minutes used', `of ${minutesAllowed(id, exam)}`)}
                      {field('total', 'Questions')}
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <p className="text-xs text-text-subtle">Skipped and unseen questions are worked out for you. Minutes are optional.</p>
          </Block>

          {withTopics.length > 0 && (
            <Block
              title="Topics (optional)"
              note="This is what shows you what to study. Short on time? Fill in only the ones you got wrong or skipped."
            >
              <TopicsEditor exam={exam} sections={withTopics} draft={draft} errors={shown} onChange={(topicId, value) => change({ topics: { ...draft.topics, [topicId]: value } })} />
            </Block>
          )}

          <Block title="More details (optional)">
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label="Rank" value={draft.rank} error={shown.rank} onChange={(rank) => change({ rank })} />
              <NumberField label="Test takers" value={draft.takers} error={shown.takers} onChange={(takers) => change({ takers })} />
              <NumberField label="Percentile" value={draft.percentile} error={shown.percentile} onChange={(percentile) => change({ percentile })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label="Answers you guessed" value={draft.guessed} error={shown.guessed} hint="A rough number is fine" onChange={(guessed) => change({ guessed })} />
              <NumberField label="Guesses that were right" value={draft.guessedRight} error={shown.guessedRight} onChange={(guessedRight) => change({ guessedRight })} />
            </div>
          </Block>
        </div>

      {importing === 'text' && <TextImport exam={exam} onClose={() => setImporting(null)} onDone={fill} />}
      {importing === 'answers' && <AnswersImport exam={exam} onClose={() => setImporting(null)} onDone={fill} />}
      {importing === 'sheet' && <SheetImport exam={exam} onClose={() => setImporting(null)} onDone={fill} />}
        <div className="sticky bottom-0 z-10 -mx-4 px-4 pt-8 pb-4 fade-bottom">
          <div className="pointer-events-auto relative flex items-center gap-4 rounded-full p-2 pl-6 shadow-e2 glass-float glass-edge">
            <p className="min-w-0 flex-1 text-sm" aria-live="polite">
              {failed ? (
                <span className="text-danger">Couldn't save. Try again.</span>
              ) : tried && Object.keys(errors).length > 0 ? (
                <span className="text-danger">Check the marked fields</span>
              ) : sections.length > 0 ? (
                <>
                  Score <span className="text-base font-semibold">{formatScore(score.score)}</span>
                  <span className="text-text-muted"> / {formatScore(score.max)}</span>
                  <span className="text-text-muted max-sm:hidden">. Does it match your result page?</span>
                </>
              ) : (
                <span className="text-text-muted">Your score will show here</span>
              )}
            </p>
            <Button variant="primary" onClick={() => void submit()}>
              {existing ? 'Save changes' : 'See my report'}
              <ArrowRight size={16} aria-hidden />
            </Button>
          </div>
        </div>
      </form>
    </AppShell>
  );
}
