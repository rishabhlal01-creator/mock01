import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Check, Download, Plus, Trash2, X } from 'lucide-react';
import { dateIn } from '../engine/dates';
import { emptyDraft, readDraft, today, type Draft, type SectionDraft } from '../engine/draft';
import { oneMarking, overall, scoreDoubt } from '../engine/score';
import { OVERALL, type ExamConfig } from '../engine/types';
import { useExam } from '../hooks/useExam';
import { useResults } from '../hooks/useResults';
import { mocksTemplate, readMocks, toCsv } from '../importers/sheet';
import { readResultText } from '../importers/text';
import { fillDraft } from '../importers/types';
import { cn } from '../lib/cn';
import { download } from '../lib/download';
import { formatScore } from '../lib/format';
import { saveResult } from '../storage/db';
import { CellInput, Field } from '../components/form/Fields';
import { CAN_READ_PHOTOS, PhotoPicker, type ReadFile } from '../components/import/Importers';
import { Block } from '../components/report/Block';
import { AppShell, PageHeader } from '../components/ui/AppShell';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';

interface Item {
  key: string;
  draft: Draft;
  /** Where it came from and what to check. */
  notes: string[];
}

const blank = (exam: ExamConfig): Item => ({ key: crypto.randomUUID(), draft: emptyDraft(exam), notes: [] });
const keptKey = (exam: ExamConfig) => `unsaved-many:${exam.id}`;
function kept(exam: ExamConfig): Item[] | null {
  try {
    const items = JSON.parse(localStorage.getItem(keptKey(exam)) ?? 'null') as Item[] | null;
    return items?.length ? items.map((x) => ({ ...x, draft: { ...emptyDraft(exam), ...x.draft } })) : null;
  } catch {
    return null;
  }
}

/** Several mocks at once: typed, from a photo or PDF each, or from a spreadsheet with a row each. */
export function ManyScreen() {
  const exam = useExam();
  return <Many key={exam.id} exam={exam} />;
}

function Many({ exam }: { exam: ExamConfig }) {
  const navigate = useNavigate();
  const { state } = useResults();
  const [items, setItems] = useState<Item[]>(() => kept(exam) ?? [blank(exam), blank(exam)]);
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [sheetError, setSheetError] = useState<string>();

  useEffect(() => {
    try {
      localStorage.setItem(keptKey(exam), JSON.stringify(items));
    } catch {
      /* storage may be blocked; the form still works */
    }
  }, [items, exam]);

  const read = useMemo(() => items.map((x) => readDraft(x.draft, exam)), [items, exam]);
  const isBlank = (i: number) => read[i].sections.length === 0 && Object.keys(read[i].errors).every((k) => k === 'sections');
  const ready = items.filter((_, i) => !isBlank(i)).length;

  const change = (key: string, patch: Partial<Draft>) => setItems((all) => all.map((x) => (x.key === key ? { ...x, draft: { ...x.draft, ...patch } } : x)));
  /** New mocks take the place of cards nothing was typed in. */
  const add = (more: Item[]) => setItems((all) => [...all.filter((x) => Object.values(x.draft.sections).some((s) => s.right || s.wrong || s.marks)), ...more]);

  const fromPhotos = (files: ReadFile[]) => {
    add(
      files.map(({ file, text, unsure }) => {
        const r = readResultText(text, exam);
        const item = blank(exam);
        // The day written on the page, or else the day the picture was made.
        const day = dateIn(text) ?? today(new Date(file.lastModified));
        const draft = { ...(r.ok ? fillDraft(item.draft, r.data, exam) : item.draft), date: day <= today() ? day : today() };
        const notes = r.ok ? [`From ${file.name}. Compare every number with it, and check the date`, ...(unsure.length ? [`Hard to read: ${unsure.slice(0, 6).join(', ')}`] : []), ...r.data.notes] : [`${file.name} could not be read. Type its numbers here`];
        return { ...item, draft, notes };
      }),
    );
    return undefined;
  };
  const fromSheet = (content: string) => {
    const r = readMocks(content, exam);
    if (!r.ok) return setSheetError(r.error);
    setSheetError(undefined);
    add(r.list.map(({ name, platform, date, data }) => ({ ...blank(exam), draft: { ...fillDraft(emptyDraft(exam), data, exam), name, platform, date: date && date <= today() ? date : today() }, notes: date ? [] : ['No date was found, so it is set to today'] })));
  };

  async function save() {
    setTried(true);
    if (ready === 0) return setProblem('Fill in at least one mock');
    if (read.some((r, i) => !isBlank(i) && Object.keys(r.errors).length > 0)) return setProblem('Check the marked mocks');
    const before = state.status === 'ready' ? state.results.length : 0;
    try {
      let n = 0;
      for (const [i, x] of items.entries()) {
        if (isBlank(i)) continue;
        n++;
        const { fields, sections } = read[i];
        await saveResult({ id: crypto.randomUUID(), createdAt: Date.now() + n, ...fields, name: x.draft.name.trim() || `Mock ${before + n}`, sections });
      }
      localStorage.removeItem(keptKey(exam));
    } catch {
      return setProblem("Couldn't save. Try again");
    }
    navigate('/progress');
  }

  return (
    <AppShell width="narrow" dock={false} examSwitch>
      <PageHeader kicker="Add several" title={`${exam.name} mocks`} description="Then see them compared, with what they say together." />
      <div className="flex flex-col gap-6">
        <Block title="Fill in faster (optional)" note="Each file or row becomes one mock below. Check the numbers before you save.">
          {CAN_READ_PHOTOS && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">Photos, screenshots or PDFs, one for each mock</h3>
              <PhotoPicker label="Photos or PDFs, one for each mock" exam={exam} onRead={fromPhotos} />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">A spreadsheet, one row for each mock</h3>
            <div className="flex flex-wrap items-center gap-2">
              <Button icon={<Download size={16} aria-hidden />} onClick={() => download(`${exam.id}-mocks.csv`, toCsv(mocksTemplate(exam)), 'text/csv')}>
                Get the template
              </Button>
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv"
                aria-label="Spreadsheet with a row for each mock"
                className="min-h-touch max-w-full text-sm file:mr-3 file:min-h-touch file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary file:px-5 file:text-text"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) fromSheet(file.size > 2_000_000 ? '' : await file.text());
                }}
              />
            </div>
            {sheetError && (
              <p role="alert" className="rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
                {sheetError}.
              </p>
            )}
          </div>
        </Block>

        {items.map((x, i) => (
          <MockCard
            key={x.key}
            number={i + 1}
            exam={exam}
            item={x}
            // Until the first try, only problems with something already typed.
            errors={isBlank(i) ? {} : Object.fromEntries(Object.entries(read[i].errors).filter(([, v]) => tried || !v.startsWith('Needed')))}
            sections={read[i].sections}
            onChange={(patch) => change(x.key, patch)}
            onRemove={items.length > 1 ? () => setItems(items.filter((y) => y.key !== x.key)) : undefined}
          />
        ))}
        <Button className="self-start" icon={<Plus size={16} aria-hidden />} onClick={() => setItems([...items, blank(exam)])}>
          Add another mock
        </Button>
        <p className="text-xs text-text-subtle">Topics, minutes and rank can be added later: open a mock's report and choose Edit.</p>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 px-4 pt-8 pb-4 fade-bottom">
        <div className="pointer-events-auto relative flex items-center gap-4 rounded-full p-2 pl-6 shadow-e2 glass-float glass-edge">
          <p className="min-w-0 flex-1 text-sm" aria-live="polite">
            {problem && tried ? <span className="text-danger">{problem}</span> : ready === 0 ? <span className="text-text-muted">Nothing filled in yet</span> : `${ready} mock${ready === 1 ? '' : 's'} filled in`}
          </p>
          <Button variant="primary" onClick={() => void save()}>
            Save and compare
            <ArrowRight size={16} aria-hidden />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function MockCard({ number, exam, item, errors, sections, onChange, onRemove }: { number: number; exam: ExamConfig; item: Item; errors: Record<string, string>; sections: ReturnType<typeof readDraft>['sections']; onChange: (patch: Partial<Draft>) => void; onRemove?: () => void }) {
  const { draft } = item;
  const columns = [
    { key: 'right', label: 'Right', Icon: Check, tone: 'text-success' },
    { key: 'wrong', label: 'Wrong', Icon: X, tone: 'text-danger' },
    // The score is worth asking for only where right and wrong can't tell it.
    ...(oneMarking(exam) ? [] : [{ key: 'marks', label: 'Marks', Icon: null, tone: '' } as const]),
  ] as const;
  const grid = cn('grid items-center gap-1.5', columns.length === 3 ? 'grid-cols-[minmax(0,1fr)_repeat(2,calc(var(--spacing)*12))_calc(var(--spacing)*15)]' : 'grid-cols-[minmax(0,1fr)_repeat(2,calc(var(--spacing)*16))]');
  const rows = draft.scope === 'overall' ? [{ id: OVERALL, shortName: 'Whole test' }] : exam.sections;
  const test = { sections, pattern: draft.pattern };
  const score = overall(test, exam);
  const nameOf = (path: string) => [exam.sections.find((s) => path.startsWith(`${s.id}.`))?.shortName, path.split('.').at(-1)].filter(Boolean).join(' ');
  return (
    <Block title={draft.name.trim() || `Mock ${number}`}>
      {item.notes.length > 0 && (
        <div className="flex flex-col gap-1 rounded-md bg-accent-subtle p-4 text-sm break-words">
          {item.notes.map((n) => (
            <p key={n}>{n}.</p>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Name (optional)" placeholder={`Mock ${number}`} value={draft.name} onChange={(name) => onChange({ name })} maxLength={60} />
        <Field label="Platform (optional)" value={draft.platform} onChange={(platform) => onChange({ platform })} maxLength={40} />
        <Field label="Date" type="date" max={today()} value={draft.date} error={errors.date} onChange={(date) => onChange({ date })} />
      </div>
      <Segmented
        label="How detailed is this result?"
        value={draft.scope}
        onChange={(scope) => onChange({ scope })}
        options={[
          { value: 'sections', label: 'By section' },
          { value: 'overall', label: 'Totals only' },
        ]}
      />
      <div>
        <div className={cn(grid, 'pb-2 text-xs text-text-muted')}>
          <span />
          {columns.map(({ key, label, Icon, tone }) => (
            <span key={key} className="flex items-center justify-center gap-1">
              {Icon && <Icon size={12} strokeWidth={3} aria-hidden className={tone} />}
              {label}
            </span>
          ))}
        </div>
        <ul className="divide-y divide-border border-y border-border">
          {rows.map((s) => (
            <li key={s.id} className={cn(grid, 'py-2')}>
              <span className="text-sm">{s.shortName}</span>
              {columns.map(({ key, label }) => (
                <CellInput
                  key={key}
                  label={`${s.shortName}: ${label.toLowerCase()}`}
                  value={draft.sections[s.id][key]}
                  invalid={Boolean(errors[`${s.id}.${key}`])}
                  onChange={(v) => onChange({ sections: { ...draft.sections, [s.id]: { ...draft.sections[s.id], [key]: v } as SectionDraft } })}
                />
              ))}
            </li>
          ))}
        </ul>
      </div>
      {Object.keys(errors).filter((k) => k !== 'date').length > 0 && (
        <div role="alert" className="rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
          {Object.entries(errors)
            .filter(([k]) => k !== 'date')
            .map(([k, v]) => (
              <p key={k}>
                {nameOf(k)}: {v}.
              </p>
            ))}
        </div>
      )}
      <div className="flex min-h-touch flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          {sections.length > 0 && (
            <>
              Score <span className="font-semibold">{scoreDoubt(test, exam) ? `about ${formatScore(Math.round(score.score))}` : formatScore(score.score)}</span> <span className="text-text-muted">/ {formatScore(score.max)}</span>
            </>
          )}
        </p>
        {onRemove && (
          <Button variant="ghost" icon={<Trash2 size={16} aria-hidden />} onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
    </Block>
  );
}
