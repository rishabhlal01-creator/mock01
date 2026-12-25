import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowRight, ClipboardPaste, FileSpreadsheet, ImageUp, Layers, ListChecks, TriangleAlert } from 'lucide-react';
import { exams, findExam } from '../config/exams';
import { changePattern, draftFrom, emptyDraft, readDraft, today, type Draft, type SectionDraft } from '../engine/draft';
import { minutesAllowed, oneMarking, overall, scoreDoubt, sectionMarks, fullMarks, withPattern } from '../engine/score';
import { OVERALL, type ExamConfig, type Result } from '../engine/types';
import { chooseExam, useExam } from '../hooks/useExam';
import { useResults } from '../hooks/useResults';
import { cn } from '../lib/cn';
import { formatScore } from '../lib/format';
import { isPersistent, saveResult } from '../storage/db';
import { Field, NumberField, SelectField } from '../components/form/Fields';
import { TopicsEditor } from '../components/form/TopicsEditor';
import { AnswersImport, CAN_READ_PHOTOS, PhotoImport, SheetImport, TextImport, type Source } from '../components/import/Importers';
import { fillDraft, type Imported } from '../importers/types';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button, buttonClass } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/State';

/** Shown where questions carry different marks, so each kind of number tells something else. */
const methodNote = ({ doubt }: ExamConfig): Record<Draft['method'], string> => ({
  counts: doubt ? `${doubt.what[0].toUpperCase()}${doubt.what.slice(1)}, so add your marks too if your result page shows them. Without them the score is an estimate.` : '',
  marks: 'Right and wrong are worked out as closely as your marks allow. If you know them, use “Right and wrong” instead.',
  only: 'For a scorecard that shows nothing but marks. You will see your score and section cut-offs, but not accuracy, attempts or weak topics.',
});

/** What was typed but not saved yet, for each exam, so a refresh or a switch loses nothing. */
const keptKey = (exam: ExamConfig) => (exam === exams[0] ? 'unsaved-result' : `unsaved-result:${exam.id}`);
function kept(exam: ExamConfig): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(keptKey(exam)) ?? 'null') as Draft | null;
    return d && { ...emptyDraft(exam), ...d };
  } catch {
    return null;
  }
}
function keep(d: Draft | null, exam: ExamConfig) {
  try {
    if (d) localStorage.setItem(keptKey(exam), JSON.stringify(d));
    else localStorage.removeItem(keptKey(exam));
  } catch {
    /* storage may be blocked; the form still works */
  }
}

export function AddScreen() {
  const { id } = useParams();
  const exam = useExam();
  const { state } = useResults();
  const existing = id && state.status === 'ready' ? state.all.find((r) => r.id === id) : undefined;

  // Editing a result of the other exam moves the app there.
  const other = existing && existing.examId !== exam.id && findExam(existing.examId);
  useEffect(() => {
    if (other) chooseExam(other.id);
  }, [other]);

  if (!id) return <Form key={exam.id} exam={exam} />;
  if (state.status === 'loading' || other) {
    return (
      <AppShell width="narrow" dock={false}>
        <Skeleton className="h-96" />
      </AppShell>
    );
  }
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
  return <Form key={id} exam={exam} existing={existing} />;
}

function Form({ exam, existing }: { exam: ExamConfig; existing?: Result }) {
  const navigate = useNavigate();
  const [restored] = useState(() => (existing ? null : kept(exam)));
  const [draft, setDraft] = useState<Draft>(() => (existing ? draftFrom(existing, exam) : (restored ?? emptyDraft(exam))));
  const [showRestored, setShowRestored] = useState(restored !== null);
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saves, setSaves] = useState(true);
  const page = useRef<HTMLDivElement>(null);
  const [importing, setImporting] = useState<Source | null>(null);
  const [filled, setFilled] = useState<{ source: Source; notes: string[] } | null>(null);

  useEffect(() => void isPersistent().then(setSaves), []);

  const { errors, sections, fields } = useMemo(() => readDraft(draft, exam), [draft, exam]);
  /** The version of the paper this test followed. */
  const paper = withPattern(exam, draft.pattern);
  const one = oneMarking(paper);
  // Before the first try, show only problems with something already typed, never "needed".
  const shown = Object.fromEntries(Object.entries(errors).filter(([k, v]) => tried || !(v.startsWith('Needed') || v.startsWith('How many') || k === 'sections')));

  const change = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (!existing) keep(next, exam);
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
      if (!existing) keep(null, exam);
      navigate(`/report/${result.id}`, { replace: Boolean(existing) });
    } catch {
      setFailed(true);
    }
  }

  const ids = draft.scope === 'overall' ? [OVERALL] : exam.sections.map((s) => s.id);
  const withTopics = draft.scope === 'sections' ? sections.filter((s) => s.basis !== 'marks' && s.right + s.wrong <= s.total) : [];
  const test = { sections, pattern: draft.pattern };
  const score = overall(test, exam);
  const doubt = scoreDoubt(test, exam);

  return (
    <AppShell width="narrow" dock={false} examSwitch={!existing}>
      <PageHeader kicker={existing ? 'Edit your' : 'Add your'} title={`${exam.name} result`} description="From any mock platform, or the real exam. It takes about a minute." actions={!existing && <Link to="/add-many" className={buttonClass('secondary')}><Layers size={16} strokeWidth={1.75} aria-hidden />Add several mocks</Link>} />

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
                  keep(null, exam);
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
              {exam.pattern && (
                <SelectField label="Paper pattern" value={draft.pattern} onChange={(pattern) => change(changePattern(draft, pattern, exam))}>
                  {[exam.pattern, ...(exam.older ?? [])].map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectField>
              )}
            </div>
            {draft.kind === 'real' && <p className="text-sm text-text-muted">{exam.realExamNote}</p>}
          </Block>

          <Block title="Fill in faster (optional)" note="Bring in your numbers, then check them below before saving.">
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ...(CAN_READ_PHOTOS ? ([['photo', 'Upload photo or PDF', ImageUp]] as const) : []),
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
                  Filled from {filled.source === 'photo' ? 'your photo or PDF' : filled.source === 'text' ? 'your result page' : filled.source === 'answers' ? 'your answers' : 'your spreadsheet'}. Check the numbers before you save.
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
                  { value: 'marks', label: one ? 'Marks' : 'Marks and attempts' },
                  ...(exam.guided ? [{ value: 'only' as const, label: 'Only marks' }] : []),
                ]}
              />
            </div>
            {(!one || draft.method === 'only') && <p className="text-sm text-text-muted">{methodNote(exam)[draft.method]}</p>}
            {shown.sections && (
              <p role="alert" tabIndex={-1} className="rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
                {shown.sections}.
              </p>
            )}
            <div className="flex flex-col divide-y divide-border">
              {ids.map((id) => {
                const s = draft.sections[id];
                const section = paper.sections.find((x) => x.id === id);
                const full = formatScore(section ? sectionMarks(section) : fullMarks(paper));
                const field = (key: keyof SectionDraft, label: string, placeholder = '') => (
                  <NumberField label={label} placeholder={placeholder} value={s[key]} error={shown[`${id}.${key}`]} onChange={(v) => changeSection(id, { [key]: v })} />
                );
                return (
                  <fieldset key={id} className="min-w-0 py-5 first:pt-0 last:pb-0">
                    <legend className="float-left mb-3 w-full text-base font-medium">{section?.name ?? 'Whole test'}</legend>
                    {section?.separate && <p className="clear-both mb-3 text-sm text-text-muted">{section.separate}</p>}
                    {id === OVERALL && paper.sections.some((x) => x.separate) && (
                      <p className="clear-both mb-3 text-sm text-text-muted">Without {paper.sections.filter((x) => x.separate).map((x) => x.name).join(' and ')}, which doesn't count here.</p>
                    )}
                    <div className={cn('clear-both grid grid-cols-2 gap-3', exam.calls ? 'sm:grid-cols-3' : !one && draft.method === 'counts' ? 'sm:grid-cols-5' : 'sm:grid-cols-4')}>
                      {draft.method === 'only' ? (
                        field('marks', 'Marks', `of ${full}`)
                      ) : draft.method === 'counts' ? (
                        <>
                          {field('right', 'Right')}
                          {field('wrong', 'Wrong')}
                          {!one && field('marks', 'Marks', `of ${full}`)}
                        </>
                      ) : (
                        <>
                          {field('marks', 'Marks')}
                          {field('attempted', 'Attempted')}
                        </>
                      )}
                      {exam.calls && section && !section.separate && field('percentile', 'Percentile')}
                      {field('minutes', 'Minutes used', `${exam.sharedClock?.sections.includes(id) ? 'about' : 'of'} ${minutesAllowed(id, paper)}`)}
                      {draft.method !== 'only' && field('total', 'Questions')}
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <p className="text-xs text-text-subtle">{draft.method === 'only' ? `Minutes${exam.calls ? ' and percentiles' : ''} are optional.` : `Skipped and unseen questions are worked out for you. Minutes${!one && draft.method === 'counts' ? ' and marks' : ''}${exam.calls ? ' and percentiles' : ''} are optional.`}
              {exam.calls && ' Your total percentile goes under More details.'}</p>
          </Block>

          {withTopics.length > 0 && (
            <Block
              title="Topics (optional)"
              note="This is what shows you what to study. Short on time? Fill in only the ones you got wrong or skipped."
            >
              <TopicsEditor exam={paper} sections={withTopics} draft={draft} errors={shown} onChange={(topicId, value) => change({ topics: { ...draft.topics, [topicId]: value } })} />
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

      {importing === 'photo' && <PhotoImport exam={paper} onClose={() => setImporting(null)} onDone={fill} />}
      {importing === 'text' && <TextImport exam={paper} onClose={() => setImporting(null)} onDone={fill} />}
      {importing === 'answers' && <AnswersImport exam={paper} onClose={() => setImporting(null)} onDone={fill} />}
      {importing === 'sheet' && <SheetImport exam={paper} onClose={() => setImporting(null)} onDone={fill} />}
        <div className="sticky bottom-0 z-10 -mx-4 px-4 pt-8 pb-4 fade-bottom">
          <div className="pointer-events-auto relative flex items-center gap-4 rounded-full p-2 pl-6 shadow-e2 glass-float glass-edge">
            <p className="min-w-0 flex-1 text-sm" aria-live="polite">
              {failed ? (
                <span className="text-danger">Couldn't save. Try again.</span>
              ) : tried && Object.keys(errors).length > 0 ? (
                <span className="text-danger">Check the marked fields</span>
              ) : sections.length > 0 ? (
                <>
                  Score <span className="text-base font-semibold">{doubt ? `about ${formatScore(Math.round(score.score))}` : formatScore(score.score)}</span>
                  <span className="text-text-muted"> / {formatScore(score.max)}</span>
                  <span className="text-text-muted max-sm:hidden">{doubt ? '. Add your marks for the exact score' : '. Does it match your result page?'}</span>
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
