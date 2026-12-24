import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { ibpsCsaMains as exam } from '../src/config/exams/ibps-csa-mains';
import { sscCglTier1 } from '../src/config/exams/ssc-cgl-tier1';
import { samples } from '../src/config/sample';
import { makeBackup, readBackup } from '../src/engine/backup';
import { addDays } from '../src/engine/dates';
import { changePattern, draftFrom, emptyDraft, readDraft } from '../src/engine/draft';
import { areas, breakEven, checkMinimums, diagnose, gainFrom, markFlow, topicAreas, trend } from '../src/engine/insights';
import { buildPlan, stepText } from '../src/engine/plan';
import { fullMarks, markingOf, marksRange, minutesAllowed, oneMarking, overall, scoreDoubt, sectionMarks, withPattern } from '../src/engine/score';
import { OVERALL, type Result } from '../src/engine/types';
import { readSheet, template, toCsv } from '../src/importers/sheet';
import { readResultText } from '../src/importers/text';
import { fillDraft } from '../src/importers/types';

const sample = samples[exam.id];
const day = '2026-12-24';
const paper = (e: typeof exam) => e.sections.map((s) => [s.shortName, s.questionCount, sectionMarks(s), s.durationMinutes]);

describe('the paper', () => {
  it('matches section D of the CRP CSA-XVI notification', () => {
    expect(paper(exam)).toEqual([['Awareness', 40, 50, 20], ['English', 40, 40, 35], ['Reasoning', 40, 60, 35], ['Quant', 40, 50, 35]]);
    expect([fullMarks(exam), minutesAllowed(OVERALL, exam)]).toEqual([200, 125]);
  });
  it('matches section D of the CRP CSA-XV notification for 2025', () => {
    const e = withPattern(exam, '2025');
    expect(paper(e)).toEqual([['Awareness', 40, 50, 20], ['English', 40, 40, 35], ['Reasoning', 40, 60, 35], ['Quant', 35, 50, 30]]);
    expect([fullMarks(e), minutesAllowed(OVERALL, e)]).toEqual([200, 120]);
  });
  it('matches the 190-question paper of 2024', () => {
    const e = withPattern(exam, '2024');
    expect(paper(e)).toEqual([['Awareness', 50, 50, 35], ['English', 40, 40, 35], ['Reasoning', 50, 60, 45], ['Quant', 50, 50, 45]]);
    expect([fullMarks(e), minutesAllowed(OVERALL, e)]).toEqual([200, 160]);
  });
  it.each([undefined, '2025', '2024'])('has question groups that add up to each section (%s)', (pattern) => {
    for (const s of withPattern(exam, pattern).sections.filter((x) => x.groups)) {
      expect(s.groups!.reduce((n, g) => n + g.count, 0), s.id).toBe(s.questionCount);
      expect(s.groups!.reduce((n, g) => n + g.count * g.marks, 0), s.id).toBe(sectionMarks(s));
    }
  });
  it('takes a quarter of the marks for a wrong answer, in every section and year', () => {
    for (const e of [exam, withPattern(exam, '2025'), withPattern(exam, '2024')])
      for (const s of e.sections) expect(s.marking.wrong / s.marking.correct, s.id).toBeCloseTo(-0.25);
    expect(breakEven(markingOf(OVERALL, exam))).toBeCloseTo(0.2);
  });
  it('knows that only SSC CGL has one marking for every question', () => {
    expect(oneMarking(exam)).toBeNull();
    expect(oneMarking(sscCglTier1)).toEqual({ correct: 2, wrong: -0.5 });
  });
});

describe('scores when questions carry different marks', () => {
  /** Every score these answers could have, worked out the slow way. */
  const possible = (right: number, wrong: number, two: number, one: number) => {
    const all: number[] = [];
    for (let r2 = 0; r2 <= Math.min(right, two); r2++)
      for (let w2 = 0; w2 <= Math.min(wrong, two - r2); w2++)
        if (right - r2 + (wrong - w2) <= one) all.push(right + r2 - 0.25 * (wrong + w2));
    return all;
  };
  it.each([
    ['reasoning', 20, 20],
    ['quantitative-aptitude', 10, 30],
  ])('finds the exact lowest and highest score for every answer sheet in %s', (id, two, one) => {
    for (let right = 0; right <= 40; right++)
      for (let wrong = 0; right + wrong <= 40; wrong++) {
        const all = possible(right, wrong, two, one);
        const { low, high } = marksRange(id, { total: 40, right, wrong }, exam);
        expect([low, high], `${right} right, ${wrong} wrong`).toEqual([Math.min(...all), Math.max(...all)]);
      }
  });
  it('uses the real marks when given, and explains exactly the marks lost', () => {
    const s = overall(sample, exam);
    expect(s).toMatchObject({ score: 86, max: 200, right: 76, wrong: 23, skipped: 61 });
    expect(scoreDoubt(sample, exam)).toBeNull();
    expect(s.lost.skipped + s.lost.wrong + s.lost.penalty).toBeCloseTo(s.max - s.score);
    expect(markFlow(s).at(-1)!.after).toBe(86);
    expect(markFlow(s)[3].after).toBe(86);
    expect(areas(sample, exam).reduce((n, a) => n + a.lost, 0)).toBeCloseTo(s.max - s.score);
  });
  it('says so when the score is only an estimate, and the estimate sits inside the range', () => {
    const bare: Result = { ...sample, sections: sample.sections.map(({ marks: _, ...s }) => s) };
    const doubt = scoreDoubt(bare, exam)!;
    const { score } = overall(bare, exam);
    expect(doubt.low).toBeLessThan(score);
    expect(doubt.high).toBeGreaterThan(score);
    expect(doubt.low).toBeLessThanOrEqual(86);
    expect(doubt.high).toBeGreaterThanOrEqual(86);
    // English has 1-mark questions only, so its score is exact without marks.
    expect(scoreDoubt({ sections: [sample.sections[1]] }, exam)).toBeNull();
  });
  it('gains every lost mark when a whole area becomes right', () => {
    for (const a of areas(sample, exam)) expect(gainFrom(a, a.total), a.id).toBeCloseTo(a.lost);
  });
  it('compares tests of different years by their own full marks', () => {
    const old: Result = { ...sample, id: 'old', pattern: '2025', date: '2025-11-29', sections: [{ sectionId: 'quantitative-aptitude', total: 35, right: 35, wrong: 0, minutes: null, topics: [] }] };
    expect(trend([sample, old], exam)[0]).toMatchObject({ max: 50, percent: 1 });
    expect(topicAreas([sample, old], exam).length).toBeGreaterThan(20);
  });
});

describe('advice for this exam', () => {
  it('does not call a good Mains attempt a slow one', () => {
    // 60% attempted at 88% accuracy: above what analysts called good in 2025.
    const good: Result = { ...sample, sections: exam.sections.map((s) => ({ sectionId: s.id, total: 40, right: 21, wrong: 3, minutes: null, topics: [] })) };
    expect(diagnose(good, exam).profile).toBe('strong');
  });
  it('checks each section against the student’s own minimum, scaled for short tests', () => {
    const checks = checkMinimums(sample, exam, { english: 25, reasoning: 20 });
    expect(checks).toMatchObject([{ sectionId: 'english', margin: -1.5 }, { sectionId: 'reasoning', margin: 7.75 }]);
    const half: Result = { ...sample, sections: [{ sectionId: 'english', total: 20, right: 10, wrong: 0, minutes: null, topics: [] }] };
    expect(checkMinimums(half, exam, { english: 25 })[0]).toMatchObject({ need: 12.5, margin: -2.5 });
  });
  it('plans only the days that are left when the exam is this week', () => {
    const p = buildPlan([sample], exam, { examDate: addDays(day, 3), hoursPerDay: 4, daysPerWeek: 6 }, day, 1);
    expect(p.weeks).toHaveLength(1);
    const [w] = p.weeks;
    expect(w.items.reduce((n, x) => n + x.hours, 0) + w.mocks * 3 + w.reviseHours).toBeLessThanOrEqual(12);
    // Several short topics, not two long ones.
    expect(w.items.length).toBeGreaterThanOrEqual(4);
  });
  it('drops "redo after 10 days" when the exam is sooner than that', () => {
    const [section] = exam.sections;
    expect(stepText('revise', section.topics[0], section, 3)).not.toContain('10 days');
    expect(stepText('revise', section.topics[0], section, 40)).toContain('10 days');
    expect(stepText('revise', section.topics[0], section)).toContain('10 days');
  });
  it('counts three hours for a 125-minute mock and its review', () => {
    const p = buildPlan([sample], exam, { examDate: addDays(day, 70), hoursPerDay: 3, daysPerWeek: 6 }, day, 1);
    for (const w of p.weeks) expect(w.items.reduce((n, x) => n + x.hours, 0) + w.mocks * 3 + w.reviseHours).toBeLessThanOrEqual(18);
  });
});

describe('official 2025 cut-offs', () => {
  const { rows, categories } = exam.cutoffs!;
  it('has a value or a gap for each state and category', () => {
    expect(Object.keys(rows)).toHaveLength(35);
    for (const [state, row] of Object.entries(rows)) expect(row, state).toHaveLength(categories.length);
  });
  it('holds only scores the marking can produce: steps of a quarter mark out of 200', () => {
    for (const n of Object.values(rows).flat()) if (n !== null) expect(Math.abs(n * 8 - Math.round(n * 8))).toBeLessThan(0.05);
  });
  it('matches the notice where checked by hand', () => {
    expect(rows['Uttar Pradesh'].slice(0, 5)).toEqual([29.5, 25.5, 38.25, 40.25, 42.25]);
    expect(rows['West Bengal'][4]).toBe(44.75);
    expect(rows['Ladakh'].slice(0, 5)).toEqual([null, 36.13, null, null, 24.63]);
  });
});

describe('the form and imports', () => {
  it('round-trips a saved result, marks and pattern included', () => {
    const { errors, sections, fields } = readDraft(draftFrom(sample, exam), exam, day);
    expect(errors).toEqual({});
    expect({ ...fields, sections, id: 'sample', createdAt: 0 }).toEqual(sample);
  });
  it('changes question counts with the year, but not ones the student typed', () => {
    const d = emptyDraft(exam);
    d.sections.reasoning.total = '20';
    const next = changePattern(d, '2024', exam);
    expect([next.sections.reasoning.total, next.sections['quantitative-aptitude'].total, next.sections[OVERALL].total]).toEqual(['20', '50', '190']);
  });
  it('refuses marks these answers cannot give', () => {
    const d = emptyDraft(exam);
    d.sections.english = { ...d.sections.english, right: '25', wrong: '6', marks: '30' };
    expect(readDraft(d, exam, day).errors['english.marks']).toBe('25 right and 6 wrong give 23.5 marks');
    d.sections.english.marks = '23.5';
    expect(readDraft(d, exam, day).errors).toEqual({});
  });
  it('reads the real score from a pasted result page', () => {
    const page = 'Your Score 86.25 / 200 Rank 1860 / 11200 Attempted 99/160 Correct 76/160 Incorrect 23/160 Skipped 61/160';
    const r = readResultText(page, exam);
    expect(r).toMatchObject({ ok: true, data: { sections: { [OVERALL]: { total: 160, right: 76, wrong: 23, marks: 86.25 } }, rank: 1860, takers: 11200 } });
  });
  it('reads one section at a time, and notices a whole-test page', () => {
    const r = readResultText('Reasoning Score: 27.75/60 Correct 20 Incorrect 4 Skipped 16 Time taken: 35:00', exam, 'reasoning');
    expect(r).toMatchObject({ ok: true, data: { sections: { reasoning: { total: 40, right: 20, wrong: 4, marks: 27.75, minutes: 35 } } } });
    expect(readResultText('Correct 76/160 Incorrect 23/160 Skipped 61/160', exam, 'reasoning')).toMatchObject({ ok: false, error: expect.stringContaining('whole test') });
  });
  it('reads a spreadsheet with a marks column', () => {
    const rows = template('topics', exam);
    expect(rows[0].at(-1)).toBe('Marks');
    expect(template('topics', sscCglTier1)[0]).not.toContain('Marks');
    for (const s of sample.sections) {
      const config = exam.sections.find((x) => x.id === s.sectionId)!;
      const whole = rows.find((r) => r[0] === config.name && r[1] === 'Whole section')!;
      [whole[2], whole[3], whole[4], whole[5], whole[6]] = [s.right, s.wrong, s.total - s.right - s.wrong, s.minutes, s.marks ?? ''].map(String);
      for (const t of s.topics) {
        const r = rows.find((x) => x[0] === config.name && x[1] === config.topics.find((c) => c.id === t.topicId)!.name)!;
        [r[2], r[3], r[4]] = [t.right, t.wrong, t.skipped].map(String);
      }
    }
    const imported = readSheet(toCsv(rows), exam);
    if (!imported.ok) throw new Error(imported.error);
    expect(imported.data.notes).toEqual([]);
    expect(readDraft(fillDraft({ ...emptyDraft(exam), date: day }, imported.data, exam), exam, day).sections).toEqual(sample.sections);
  });
  it('backs up and restores both exams together', () => {
    const data = { results: [samples[sscCglTier1.id], sample], targets: { [exam.id]: 90, [`${exam.id}/english`]: 15 }, plans: [] };
    expect(readBackup(makeBackup(data, new Date(0)), exams)).toEqual({ ok: true, skipped: 0, backup: data });
    const odd = JSON.stringify({ ...JSON.parse(makeBackup(data, new Date(0))), targets: { [exam.id]: 900, nonsense: 5 }, results: [{ ...sample, pattern: '1999' }, { ...sample, examId: 'x' }, sample] });
    expect(readBackup(odd, exams)).toMatchObject({ ok: true, skipped: 2, backup: { targets: {}, results: [{ id: 'sample' }] } });
  });
});
