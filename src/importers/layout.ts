import { mainSections } from '../engine/score';
import type { ExamConfig } from '../engine/types';
import { findSection } from './sheet';
import { COLUMNS, isHead } from './text';

/** A piece of text and where it sits on the page, from a photo or a PDF. */
export interface Word {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const mid = (w: Word) => (w.x0 + w.x1) / 2;
const isValue = (c: Word) => /^[-−]?\d/.test(c.text);
const isLabel = (c: Word) => !isValue(c) && /[a-z]{3}/i.test(c.text);
const isColumn = (c: Word) => COLUMNS.some(([, re]) => re.test(c.text));

/** A slash is easily misread as a 1: "27140" next to "Correct" is 27/40. Only believed when it ends in a real question count. */
function withSlash(value: string, exam: ExamConfig): string {
  const counts = exam.sections.map((s) => s.questionCount);
  const whole = mainSections(exam).reduce((n, s) => n + s.questionCount, 0);
  const total = [...counts, whole].find((n) => new RegExp(`^\\d{1,3}1${n}$`).test(value) && Number(value.slice(0, -1 - String(n).length)) <= n);
  return total ? `${value.slice(0, -1 - String(total).length)}/${total}` : value;
}

/** Rows from top to bottom, each split into cells wherever there is a wide gap. */
function rowsOf(words: Word[]): Word[][] {
  const rows: Word[][] = [];
  // Icons come out as stray symbols, so anything without a letter or digit goes, except the slash in "14 / 40".
  for (const w of words.filter((x) => /[a-z0-9]|^\/$/i.test(x.text)).sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) {
    const row = rows.at(-1);
    const last = row?.at(-1);
    if (row && last && Math.abs(w.y0 + w.y1 - last.y0 - last.y1) < Math.max(w.y1 - w.y0, last.y1 - last.y0)) row.push(w);
    else rows.push([w]);
  }
  return rows.map((row) =>
    row
      .sort((a, b) => a.x0 - b.x0)
      .reduce<Word[]>((cells, w) => {
        const last = cells.at(-1);
        if (last && w.x0 - last.x1 < 0.9 * Math.min(w.y1 - w.y0, last.y1 - last.y0)) {
          cells[cells.length - 1] = { text: `${last.text} ${w.text}`, x0: last.x0, y0: Math.min(last.y0, w.y0), x1: Math.max(last.x1, w.x1), y1: Math.max(last.y1, w.y1) };
        } else cells.push(w);
        return cells;
      }, []),
  );
}

/**
 * Turns a page into text the result reader understands. On a page, a number
 * usually sits under or over its label, so reading line by line would mix them
 * up. Here each label is written next to its nearest number, and a table with a
 * row for each section is rebuilt with its columns in place.
 */
export function pageText(words: Word[], exam: ExamConfig): string {
  const rows = rowsOf(words);
  const lines: string[] = [];

  const inTable = new Set<Word[]>();
  rows.forEach((row, i) => {
    // The last row of a table is often the whole test.
    const name = findSection(row[0].text, exam)?.name ?? /^(overall|total)$/i.exec(row[0].text)?.[0];
    if (!name || row.filter(isValue).length < 2) return;
    const head = rows.slice(0, i).findLast((r) => r.filter(isColumn).length >= 2);
    if (!head) return;
    // A short name such as "QA" ends before the middle of its own heading, so that heading is left out by name and by place.
    const columns = head.filter((c) => mid(c) > row[0].x1 && !isHead(c.text) && c.x0 > row[0].x0 + (row[0].y1 - row[0].y0));
    if (!inTable.has(head)) lines.push(['Section', ...columns.map((c) => c.text)].join('\t'));
    inTable.add(head).add(row);
    const at = (c: Word) => row.slice(1).find((v) => columns.reduce((a, b) => (Math.abs(mid(b) - mid(v)) < Math.abs(mid(a) - mid(v)) ? b : a)) === c);
    lines.push([name, ...columns.map((c) => withSlash(at(c)?.text ?? '', exam))].join('\t'));
  });

  const cells = rows.filter((r) => !inTable.has(r)).flat();
  const pairs = new Map<Word, Word>();
  const used = new Set<Word>();
  const near = cells.filter(isLabel).flatMap((label) =>
    cells.filter(isValue).flatMap((value) => {
      const height = label.y1 - label.y0;
      const across = Math.min(label.x1, value.x1) - Math.max(label.x0, value.x0);
      const gap = Math.max(value.y0 - label.y1, label.y0 - value.y1);
      return across > 0 && gap > -height / 2 && gap < 2.5 * height ? [{ label, value, gap }] : [];
    }),
  );
  for (const { label, value } of near.sort((a, b) => a.gap - b.gap)) {
    if (pairs.has(label) || used.has(value)) continue;
    pairs.set(label, value);
    used.add(value);
  }

  for (const row of rows) {
    if (inTable.has(row)) continue;
    let rest: string[] = [];
    const flush = () => {
      if (rest.length) lines.push(rest.join(' '));
      rest = [];
    };
    for (const cell of row) {
      const value = pairs.get(cell);
      // A heading may be misread a little, so its key word is enough; a whole sentence is no heading.
      const heading = !value && cell.text.split(' ').length <= 6 && !/\d/.test(cell.text) ? findSection(cell.text, exam) : undefined;
      if (value || heading) {
        flush();
        lines.push(value ? `${cell.text} ${isColumn(cell) ? withSlash(value.text, exam) : value.text}` : heading!.name);
      } else if (!used.has(cell)) rest.push(cell.text);
    }
    flush();
  }
  return lines.join('\n');
}
