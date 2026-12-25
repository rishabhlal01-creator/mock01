import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ExamConfig } from '../../engine/types';
import { markAnswers, readAnswers, type Marked, hasTyped, marksFromKey } from '../../importers/answers';
import { readSheet, template, toCsv } from '../../importers/sheet';
import { pageText } from '../../importers/layout';
import { readResultText } from '../../importers/text';
import type { Imported } from '../../importers/types';
import { download } from '../../lib/download';
import { cn } from '../../lib/cn';
import { SelectField, TextArea } from '../form/Fields';
import { Meter } from '../ui/Bars';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Dialog';

export type Source = 'photo' | 'text' | 'answers' | 'sheet';
type Props = { exam: ExamConfig; onClose: () => void; onDone: (data: Imported, source: Source) => void };

/* ------------------------------ Result page text ------------------------------ */

export function TextImport({ exam, onClose, onDone }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Paste your result page"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              const r = readResultText(text, exam);
              if (r.ok) onDone(r.data, 'text');
              else setError(r.error);
            }}
          >
            Read the numbers
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-text-muted">
          <li>On your result page, select all the text and copy it.</li>
          <li>Only have a screenshot? On most phones you can open the photo, then press and hold the text to copy it.</li>
          <li>
            Paste it below. {exam.guided ? 'Each section is read when the page names it. If not, the overall numbers are read.' : 'The overall numbers are read; add sections and topics afterwards.'}
          </li>
        </ol>
        <TextArea
          label="Result page text"
          rows={8}
          value={text}
          error={error}
          placeholder={exam.guided ? 'Section  Score  Correct  Incorrect\nReasoning Ability  27.75  20  4 …' : 'Correct 55/100\nIncorrect 0/100\nSkipped 44/100 …'}
          onChange={(v) => {
            setText(v);
            setError(undefined);
          }}
        />
      </div>
    </Modal>
  );
}

/* ------------------------------ Photo, screenshot or PDF ------------------------------ */

/** The one-file preview can't carry the text reader. */
export const CAN_READ_PHOTOS = !import.meta.env.VITE_HASH_ROUTER;

/** What was read from one file. */
export interface ReadFile {
  file: File;
  text: string;
  unsure: string[];
}

/** Chooses photos and PDFs, reads them on this device and shows how far it is. */
export function PhotoPicker({ label, exam, onRead }: { label: string; exam: ExamConfig; onRead: (files: ReadFile[]) => string | undefined }) {
  const [step, setStep] = useState<{ name: string; share: number }>();
  const [error, setError] = useState<string>();
  const read = async (files: File[]) => {
    setError(undefined);
    try {
      if (!CAN_READ_PHOTOS) return;
      const { readPhotos } = await import('../../importers/photo');
      const pages = await readPhotos(files, (name, share) => setStep({ name, share }));
      setError(onRead(files.map((file, i) => ({ file, text: pages[i].map((p) => pageText(p.words, exam)).join('\n'), unsure: pages[i].flatMap((p) => p.unsure) }))));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This could not be read. Try a screenshot');
    } finally {
      setStep(undefined);
    }
  };
  return (
    <>
      <input
        type="file"
        multiple
        accept="image/*,application/pdf"
        aria-label={label}
        disabled={step !== undefined}
        className="min-h-touch max-w-full text-sm file:mr-3 file:min-h-touch file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary file:px-5 file:text-text"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (files.length > 0) void read(files);
        }}
      />
      {step && (
        <div role="status" className="flex flex-col gap-2 text-sm">
          {step.name}…
          <Meter value={step.share} label={step.name} className="h-3" />
          <p className="text-xs text-text-subtle">The first time takes longer, because the text reader (about 7 MB) is downloaded once.</p>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
          {error}.
        </p>
      )}
    </>
  );
}

const NO_TEXT = 'No text was found. Try a sharper picture, or a screenshot instead of a photo';

export function PhotoImport({ exam, onClose, onDone }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [unsure, setUnsure] = useState<string[]>([]);

  const finish = (from: string, doubts: string[]) => {
    const r = readResultText(from, exam);
    if (!r.ok) return setError(r.error);
    onDone({ ...r.data, notes: ['A photo can be misread. Compare every number with your result', ...(doubts.length ? [`Hard to read: ${doubts.slice(0, 6).join(', ')}`] : []), ...r.data.notes] }, 'photo');
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Upload a photo or PDF"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {text && (
            <Button variant="primary" onClick={() => finish(text, unsure)}>
              Read the numbers
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-text-muted">
          A screenshot works best. If your result is spread over several screens, choose them all together. They are read on this device and never uploaded anywhere.
        </p>
        <PhotoPicker
          label="Photos or PDF of your result"
          exam={exam}
          onRead={(files) => {
            const all = files.map((f) => f.text).join('\n');
            const doubts = files.flatMap((f) => f.unsure);
            setText(all.trim());
            setUnsure(doubts);
            if (!all.trim()) return NO_TEXT;
            finish(all, doubts);
          }}
        />
        {error && text && <TextArea label="This is what could be read. Correct it here, or type the numbers in the form" rows={8} value={text} error={error} onChange={(v) => (setText(v), setError(undefined))} />}
      </div>
    </Modal>
  );
}

/* ------------------------------ Answers and key ------------------------------ */

export function AnswersImport({ exam, onClose, onDone }: Props) {
  const [part, setPart] = useState('all');
  const [yours, setYours] = useState('');
  const [key, setKey] = useState('');
  const [marked, setMarked] = useState<Marked[] | null>(null);
  const [error, setError] = useState<{ field: 'yours' | 'key'; text: string }>();
  const [tags, setTags] = useState<Record<number, string>>({});
  const sectionId = part === 'all' ? null : part;
  const count = (s: string) => {
    if (!s.trim()) return undefined;
    const r = readAnswers(s, exam.sections.some(hasTyped));
    return r.ok ? `${r.list.length} answers read` : undefined;
  };

  const misses = marked?.filter((m) => m.outcome !== 'right') ?? [];
  const finish = () => {
    if (!marked) return;
    const data: Imported = { sections: {}, topics: {}, notes: [] };
    for (const m of marked) {
      const s = (data.sections[m.sectionId] ??= { total: 0, right: 0, wrong: 0 });
      s.total++;
      if (m.outcome === 'right') s.right++;
      if (m.outcome === 'wrong') s.wrong++;
      const topic = tags[m.number];
      if (topic && m.outcome !== 'right') {
        const t = (data.topics![topic] ??= { right: 0, wrong: 0, skipped: 0 });
        t[m.outcome]++;
      }
    }
    for (const [id, part] of Object.entries(data.sections)) {
      part.marks = marksFromKey(marked.filter((m) => m.sectionId === id), exam.sections.find((x) => x.id === id)!);
    }
    onDone(data, 'answers');
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Mark your answers"
      footer={
        marked ? (
          <>
            <Button onClick={() => setMarked(null)}>Back</Button>
            <Button variant="primary" onClick={finish}>
              Fill the form
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                const r = markAnswers(yours, key, sectionId, exam);
                if (r.ok) setMarked(r.list);
                else setError({ field: r.field, text: r.error });
              }}
            >
              Mark them
            </Button>
          </>
        )
      }
    >
      {!marked ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-text-muted">
            {exam.sections.some(hasTyped)
              ? 'Paste your answers and the answer key, with question numbers, letters for options and numbers for typed answers: "1. A 2. C 3. 42". Both should cover every question. Leave out ones you skipped. If the key shows which were typed, your exact marks are worked out too.'
              : 'Paste your answers and the answer key. Letters or numbers both work, with or without question numbers: "1. A 2. C" or "AC-B…". Use - for a question you skipped.'}
          </p>
          <SelectField label="Which questions?" value={part} onChange={setPart}>
            <option value="all">
              Whole test: {exam.sections.map((s) => s.shortName).join(', ')} ({exam.sections.reduce((n, s) => n + s.questionCount, 0)})
            </option>
            {exam.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.questionCount})
              </option>
            ))}
          </SelectField>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextArea label="Your answers" value={yours} hint={count(yours)} error={error?.field === 'yours' ? error.text : undefined} placeholder="1. A  2. C  3. -  4. B" onChange={(v) => (setYours(v), setError(undefined))} />
            <TextArea label="Answer key" value={key} hint={count(key)} error={error?.field === 'key' ? error.text : undefined} placeholder="1. A  2. D  3. B  4. B" onChange={(v) => (setKey(v), setError(undefined))} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <ul className="grid gap-2 sm:grid-cols-2">
            {exam.sections
              .filter((s) => marked.some((m) => m.sectionId === s.id))
              .map((s) => {
                const list = marked.filter((m) => m.sectionId === s.id);
                const n = (o: Marked['outcome']) => list.filter((m) => m.outcome === o).length;
                return (
                  <li key={s.id} className="rounded-md bg-surface-subtle p-3 text-sm">
                    <span className="font-medium">{s.shortName}</span>
                    <span className="block text-text-muted">
                      {n('right')} right · {n('wrong')} wrong · {n('skipped')} skipped
                    </span>
                  </li>
                );
              })}
          </ul>
          {misses.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-medium">Which topic was each mistake? (optional)</h3>
              <p className="text-sm text-text-muted">Tagging even a few shows you exactly what to study. Leave any you're not sure of.</p>
              <ul className="divide-y divide-border border-y border-border">
                {misses.map((m) => {
                  const section = exam.sections.find((s) => s.id === m.sectionId)!;
                  return (
                    <li key={m.number} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-3 py-2">
                      <span className="text-sm">
                        Q{m.number} <span className="text-text-subtle">· {section.shortName}</span>
                        <span className={cn('block text-xs', m.outcome === 'wrong' ? 'text-danger' : 'text-text-muted')}>
                          {m.outcome === 'wrong' ? `You: ${m.given}, key: ${m.key}` : `Skipped, key: ${m.key}`}
                        </span>
                      </span>
                      <SelectField hideLabel label={`Topic of question ${m.number}`} value={tags[m.number] ?? ''} onChange={(v) => setTags({ ...tags, [m.number]: v })}>
                        <option value="">Not sure</option>
                        {section.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </SelectField>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* --------------------------------- Spreadsheet --------------------------------- */

export function SheetImport({ exam, onClose, onDone }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const templates = useMemo(
    () => [
      { kind: 'topics' as const, label: 'Counts by topic', file: `${exam.id}-topics.csv` },
      { kind: 'questions' as const, label: 'One row per question', file: `${exam.id}-questions.csv` },
    ],
    [exam.id],
  );
  const read = (content: string) => {
    const r = readSheet(content, exam);
    if (r.ok) onDone(r.data, 'sheet');
    else setError(r.error);
  };
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title="Fill from a spreadsheet"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!text.trim()} onClick={() => read(text)}>
            Read pasted cells
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">1. Get a template</h3>
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <Button key={t.kind} icon={<Download size={16} aria-hidden />} onClick={() => download(t.file, toCsv(template(t.kind, exam)), 'text/csv')}>
                {t.label}
              </Button>
            ))}
          </div>
        </div>
        <p className="text-sm text-text-muted">
          <span className="font-medium text-text">2. Fill it in</span> with Excel or Google Sheets. Leave rows blank if you don't know them.
        </p>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">3. Choose the file, saved as CSV</h3>
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            aria-label="Spreadsheet file"
            className="min-h-touch text-sm file:mr-3 file:min-h-touch file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary file:px-5 file:text-text"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) read(file.size > 2_000_000 ? '' : await file.text());
            }}
          />
          <TextArea label="Or paste the cells" rows={4} value={text} error={error} onChange={(v) => (setText(v), setError(undefined))} />
        </div>
      </div>
    </Modal>
  );
}
