import { describe, expect, it } from 'vitest';
import { ibpsCsaMains as ibps } from '../src/config/exams/ibps-csa-mains';
import { sscCglTier1 as ssc } from '../src/config/exams/ssc-cgl-tier1';
import { OVERALL } from '../src/engine/types';
import { pageText, type Word } from '../src/importers/layout';
import { readResultText } from '../src/importers/text';

/** Text at a place on the page, 20 high, as the reader reports it. */
const at = (text: string, x: number, y: number): Word => ({ text, x0: x, x1: x + text.length * 10, y0: y, y1: y + 20 });
const read = (words: Word[], exam: typeof ibps) => {
  const r = readResultText(pageText(words, exam), exam);
  if (!r.ok) throw new Error(r.error);
  return r.data;
};

describe('reading a page by position', () => {
  it('pairs each label with the number under it, not the one next in line', () => {
    const cards = ['Attempted', 'Correct', 'InCorrect', 'Skipped', 'Unseen'].map((t, i) => at(t, 100 + i * 200, 100));
    const numbers = ['55/100', '55/100', '0/100', '44/100', '1/100'].map((t, i) => at(t, 100 + i * 200, 130));
    const percents = ['55.00%', '55.00%', '0.00%', '44.00%', '1.00%'].map((t, i) => at(t, 100 + i * 200, 160));
    expect(read([...cards, ...numbers, ...percents, at('©&', 70, 130)], ssc).sections).toEqual({ [OVERALL]: { total: 100, right: 55, wrong: 0, minutes: undefined } });
  });
  it('works when the number is above its label, and when a slash was read as a 1', () => {
    const block = (name: string, y: number, [right, wrong, score]: string[]) => [
      at(name, 20, y),
      ...[score, right, wrong].map((t, i) => at(t, 20 + i * 150, y + 50)),
      ...['Score', 'Correct', 'Incorrect'].map((t, i) => at(t, 20 + i * 150, y + 75)),
    ];
    const words = [...block('Generall Financial Awareness', 0, ['14/40', '9140', '14.5/50']), ...block('Reasoning Ability', 200, ['21140', '3/40', '30/60'])];
    expect(read(words, ibps).sections).toMatchObject({ 'general-awareness': { total: 40, right: 14, wrong: 9, marks: 14.5 }, reasoning: { total: 40, right: 21, wrong: 3, marks: 30 } });
  });
  it('keeps table columns in place when a cell was missed', () => {
    const x = [20, 300, 450, 600, 750];
    const row = (cells: string[], y: number) => cells.flatMap((t, i) => (t ? [at(t, x[i], y)] : []));
    const words = [...row(['', 'Score', 'Correct', 'Incorrect', 'Time'], 0), ...row(['English Language', '', '27', '5', '33:10'], 60), ...row(['Quantitative Aptitude', '16.75', '15', '6', ''], 120)];
    const { sections, notes } = read(words, ibps);
    expect(sections).toEqual({ english: { total: 40, right: 27, wrong: 5, minutes: 33 }, 'quantitative-aptitude': { total: 40, right: 15, wrong: 6, marks: 16.75, minutes: undefined } });
    expect(notes[0]).toContain('Only English and Quant');
  });
  it('keeps a lone slash, so rank and test takers both survive', () => {
    expect(read([at('Correct', 20, 0), at('61', 300, 0), at('Wrong', 20, 40), at('23', 300, 40), at('Rank', 20, 80), at('1204', 300, 80), at('/', 345, 80), at('15000', 360, 80)], ssc)).toMatchObject({ rank: 1204, takers: 15000 });
  });
});

describe('not giving a section numbers that are not its own', () => {
  const whole = 'Correct 76/160\nIncorrect 23/160\nAttempted 99/160';
  it('ignores a row of section tabs above the overall numbers', () => {
    expect(readResultText(`Awareness\nEnglish\nReasoning\nQuant\n${whole}`, ibps)).toMatchObject({ ok: true, data: { sections: { [OVERALL]: { total: 160, right: 76 } } } });
    expect(readResultText('Awareness\nEnglish\nReasoning\nQuant\nCorrect 20\nIncorrect 4\nSkipped 16', ibps)).toMatchObject({ ok: true, data: { sections: { [OVERALL]: { total: 40 } }, notes: expect.arrayContaining([expect.stringContaining('40 questions, but the whole test has 160')]) } });
  });
  it('ignores whole-test numbers under a single section heading', () => {
    expect(readResultText(`Quant\n${whole}`, ibps)).toMatchObject({ ok: true, data: { sections: { [OVERALL]: { right: 76 } } } });
  });
});
