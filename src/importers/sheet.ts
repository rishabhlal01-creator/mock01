import { dateIn } from '../engine/dates';
import { oneMarking } from '../engine/score';
import type { ExamConfig, SectionConfig } from '../engine/types';
import { marksFromKey, type Marked } from './answers';
import { fail, type Imported, type ImportResult } from './types';

/** Splits CSV, or cells pasted from a spreadsheet, into rows. Handles quotes, tabs and semicolons. */
export function readCells(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = text.slice(0, text.indexOf('\n') < 0 ? undefined : text.indexOf('\n'));
  const mark = head.includes('\t') ? '\t' : head.split(';').length > head.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') cell += text[++i];
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === mark || c === '\n') {
      row.push(cell.trim());
      cell = '';
      if (c === '\n') {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  row.push(cell.trim());
  rows.push(row);
  return rows.filter((r) => r.some((x) => x !== ''));
}

const plain = (s: string) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

const HEADERS: Record<string, string[]> = {
  section: ['section', 'subject', 'section name'],
  topic: ['topic', 'chapter', 'topic name'],
  right: ['right', 'correct'],
  wrong: ['wrong', 'incorrect', 'in correct'],
  skipped: ['skipped', 'unattempted', 'not attempted', 'left', 'unanswered'],
  marks: ['marks', 'score', 'marks scored'],
  minutes: ['minutes', 'time', 'time taken', 'minutes used'],
  yours: ['your answer', 'my answer', 'response', 'chosen option', 'chosen answer', 'your answers'],
  key: ['correct answer', 'right answer', 'answer key', 'key', 'correct option'],
};

/** The section with exactly this name, short name or alias. */
export function sectionNamed(name: string, exam: ExamConfig): SectionConfig | undefined {
  const n = plain(name);
  return n ? exam.sections.find((s) => [s.name, s.shortName, s.id, ...s.aliases].map(plain).includes(n)) : undefined;
}

export function findSection(name: string, exam: ExamConfig): SectionConfig | undefined {
  const n = plain(name);
  if (!n) return undefined;
  return sectionNamed(name, exam) ?? exam.sections.find((s) => n.split(' ').includes(plain(s.shortName)));
}

function findTopicId(name: string, section: SectionConfig): string | undefined {
  const n = plain(name);
  const exact = section.topics.find((t) => plain(t.name) === n || plain(t.id) === n);
  if (exact) return exact.id;
  // "Profit and Loss" for "Profit, loss and discount": accept a shorter name if only one topic fits.
  const words = n.split(' ').filter((w) => w !== 'and');
  const close = words.length ? section.topics.filter((t) => words.every((w) => plain(t.name).split(' ').includes(w))) : [];
  return close.length === 1 ? close[0].id : undefined;
}

/** Reads a filled-in template: one row per topic, or one row per question. */
export function readSheet(input: string, exam: ExamConfig): ImportResult {
  if (input.startsWith('PK')) return fail(EXCEL);
  const rows = readCells(input);
  if (rows.length < 2) return fail('This has no rows to read. Fill in the template first');
  const at = Object.fromEntries(Object.entries(HEADERS).map(([k, names]) => [k, rows[0].findIndex((h) => names.includes(plain(h)))]));
  const byQuestion = at.yours >= 0 && at.key >= 0;
  if (at.section < 0 || (!byQuestion && (at.right < 0 || at.wrong < 0))) {
    return fail('The first row must be the headings from the template: Section, Topic, Right, Wrong, Skipped');
  }

  const sections: Record<string, { right: number; wrong: number; skipped: number; marks?: number; minutes?: number; whole: boolean }> = {};
  const topics: NonNullable<Imported['topics']> = {};
  const unknown = new Set<string>();
  const keyed: Record<string, Pick<Marked, 'outcome' | 'key'>[]> = {};
  for (const [i, r] of rows.slice(1).entries()) {
    const line = i + 2;
    const get = (k: string) => (at[k] >= 0 ? (r[at[k]] ?? '') : '');
    const count = (k: string) => (get(k) === '' || get(k) === '-' ? 0 : /^\d+$/.test(get(k)) ? Number(get(k)) : NaN);
    let c = { right: 0, wrong: 0, skipped: 0 };
    if (byQuestion) {
      const key = get('key').toUpperCase();
      const yours = get('yours').toUpperCase();
      if (!key && !yours) continue; // an empty template row
      if (!key) return fail(`Row ${line} has no correct answer`);
      c = { right: 0, wrong: 0, skipped: 0, [!yours || yours === '-' ? 'skipped' : yours === key ? 'right' : 'wrong']: 1 };
    } else {
      c = { right: count('right'), wrong: count('wrong'), skipped: count('skipped') };
      if (Object.values(c).some(Number.isNaN)) return fail(`Row ${line} has something that isn't a whole number`);
      if (c.right + c.wrong + c.skipped === 0) continue;
    }
    const section = findSection(get('section'), exam);
    if (!section) return fail(`Row ${line}: "${get('section').slice(0, 40) || 'blank'}" isn't a section of ${exam.name}`);
    if (byQuestion) (keyed[section.id] ??= []).push({ key: get('key').toUpperCase(), outcome: c.right ? 'right' : c.wrong ? 'wrong' : 'skipped' });
    const topicName = get('topic');
    const isWhole = !byQuestion && (topicName === '' || plain(topicName) === plain(WHOLE));
    const s = (sections[section.id] ??= { right: 0, wrong: 0, skipped: 0, whole: false });
    if (isWhole) {
      Object.assign(s, c, { whole: true });
      const minutes = Number(get('minutes'));
      if (minutes > 0) s.minutes = Math.round(minutes);
      const marks = Number(get('marks'));
      if (get('marks') !== '' && !Number.isNaN(marks) && !oneMarking(exam)) s.marks = marks;
      continue;
    }
    if (!s.whole) for (const k of ['right', 'wrong', 'skipped'] as const) s[k] += c[k];
    const id = topicName ? findTopicId(topicName, section) : undefined;
    if (!id) {
      if (topicName) unknown.add(topicName.slice(0, 40));
      continue;
    }
    const t = (topics[id] ??= { right: 0, wrong: 0, skipped: 0 });
    for (const k of ['right', 'wrong', 'skipped'] as const) t[k] += c[k];
  }
  if (Object.keys(sections).length === 0) return fail('No numbers were found. Fill in the template first');

  const notes: string[] = [];
  if (unknown.size) notes.push(`These topics weren't recognised, so they count only towards the section: ${[...unknown].join(', ')}`);
  const out: Imported['sections'] = {};
  for (const [id, s] of Object.entries(sections)) {
    const config = exam.sections.find((x) => x.id === id)!;
    const total = s.right + s.wrong + s.skipped;
    s.marks ??= keyed[id] && marksFromKey(keyed[id], config);
    if (total !== config.questionCount) notes.push(`${config.name} adds up to ${total} questions, not ${config.questionCount}`);
    out[id] = { total, right: s.right, wrong: s.wrong, ...(s.marks !== undefined ? { marks: s.marks } : {}), ...(s.minutes ? { minutes: s.minutes } : {}) };
  }
  return { ok: true, data: { sections: out, topics, notes } };
}

export const WHOLE = 'Whole section';
const EXCEL = 'This is an Excel file. In Excel or Google Sheets, save it as CSV and choose that file';

/** Blank templates, as rows. */
export function template(kind: 'topics' | 'questions', exam: ExamConfig): string[][] {
  if (kind === 'topics') {
    // The score is needed only where right and wrong can't tell it.
    const columns = ['Section', 'Topic', 'Right', 'Wrong', 'Skipped', 'Minutes', ...(oneMarking(exam) ? [] : ['Marks'])];
    const row = (section: string, topic: string) => columns.map((_, i) => [section, topic][i] ?? '');
    return [columns, ...exam.sections.flatMap((s) => [row(s.name, WHOLE), ...s.topics.map((t) => row(s.name, t.name))])];
  }
  let n = 0;
  return [
    ['Question', 'Section', 'Topic', 'Your answer', 'Correct answer'],
    ...exam.sections.flatMap((s) => Array.from({ length: s.questionCount }, () => [String(++n), s.name, '', '', ''])),
  ];
}

/** Headings of a template with one row for each mock. */
export function mocksTemplate(exam: ExamConfig): string[][] {
  const marks = !oneMarking(exam);
  return [['Name', 'Platform', 'Date', ...exam.sections.flatMap((s) => [`${s.shortName} right`, `${s.shortName} wrong`, ...(marks ? [`${s.shortName} marks`] : []), `${s.shortName} minutes`])]];
}

/** Reads that template: each row becomes a filled form, for the student to check. */
export function readMocks(input: string, exam: ExamConfig): { ok: true; list: { name: string; platform: string; date?: string; data: Imported }[] } | { ok: false; error: string } {
  if (input.startsWith('PK')) return { ok: false, error: EXCEL };
  const [head, ...rows] = readCells(input);
  if (!head || rows.length === 0) return { ok: false, error: 'This has no rows to read. Fill in the template first' };
  const at = (name: string) => head.findIndex((h) => plain(h) === plain(name));
  const list = [];
  for (const [i, row] of rows.entries()) {
    const get = (name: string) => (at(name) >= 0 ? (row[at(name)] ?? '') : '');
    const sections: Imported['sections'] = {};
    for (const s of exam.sections) {
      const [right, wrong, marks, minutes] = ['right', 'wrong', 'marks', 'minutes'].map((k) => get(`${s.shortName} ${k}`));
      if (right === '' && wrong === '') continue;
      const n = [right || '0', wrong || '0', marks || '0', minutes || '0'].map(Number);
      if (n.some(Number.isNaN)) return { ok: false, error: `Row ${i + 2}: ${s.shortName} has something that isn't a number` };
      sections[s.id] = { total: s.questionCount, right: n[0], wrong: n[1], ...(marks !== '' && { marks: n[2] }), ...(n[3] > 0 && { minutes: n[3] }) };
    }
    if (Object.keys(sections).length > 0) list.push({ name: get('Name'), platform: get('Platform'), date: dateIn(get('Date')), data: { sections, notes: [] } });
  }
  return list.length > 0 ? { ok: true, list } : { ok: false, error: `No numbers were found. The first row must have the template's headings, such as "${exam.sections[0].shortName} right"` };
}

export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map((c) => (/[",\n;]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\r\n');
}
