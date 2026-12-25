import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { cat } from '../src/config/exams/cat';
import { ibpsCsaMains } from '../src/config/exams/ibps-csa-mains';
import { xat } from '../src/config/exams/xat';
import { samples } from '../src/config/sample';
import { makeBackup, readBackup } from '../src/engine/backup';
import { addDays } from '../src/engine/dates';
import { draftFrom, emptyDraft, readDraft } from '../src/engine/draft';
import { areas, breakEven, calls, diagnose, improvedBy, markFlow, routeToTarget, timeAdvice, topicAreas } from '../src/engine/insights';
import { buildPlan, daysOf, isShort, priorities } from '../src/engine/plan';
import { compare, insights } from '../src/engine/progress';
import { countedSections, fullMarks, marksRange, minutesAllowed, oneMarking, overall, percentileFor, rightRange, scoreDoubt, sectionMarks, withPattern } from '../src/engine/score';
import { OVERALL, type ExamConfig, type Result, type SectionResult } from '../src/engine/types';
import { marksFromKey, markAnswers, readAnswers } from '../src/importers/answers';
import { pageText, type Word } from '../src/importers/layout';
import { mocksTemplate, readMocks, readSheet, template, toCsv } from '../src/importers/sheet';
import { readResultText } from '../src/importers/text';

const day = '2026-12-25';
const part = (sectionId: string, total: number, right: number, wrong: number, more: Partial<SectionResult> = {}): SectionResult => ({ sectionId, total, right, wrong, minutes: null, topics: [], ...more });
const result = (exam: ExamConfig, sections: SectionResult[], more: Partial<Result> = {}): Result => ({ ...samples[exam.id], id: 'r', percentile: null, sections, ...more });
const paper = (e: ExamConfig) => e.sections.map((s) => [s.shortName, s.questionCount, sectionMarks(s), s.durationMinutes]);

describe('XAT 2027, from the official overview', () => {
  it('has 75 questions in 170 minutes, and General Knowledge apart', () => {
    expect(paper(xat).map((x) => x.slice(0, 3))).toEqual([['Verbal', 26, 26], ['Decisions', 21, 21], ['Quant and DI', 28, 28], ['GK', 20, 20]]);
    expect([fullMarks(xat), minutesAllowed(OVERALL, xat), xat.sharedClock!.minutes, minutesAllowed('gk', xat)]).toEqual([75, 170, 170, 10]);
  });
  const mock = [part('verbal', 26, 11, 5), part('decision', 21, 9, 6), part('quant', 28, 10, 3), part('gk', 20, 8, 10)];
  it('takes 0.10 for each question left after 12, counted across the three sections', () => {
    // 30 right, 14 wrong, 31 left: 30 − 3.5 − 19 × 0.10
    const s = overall({ sections: mock }, xat);
    expect(s.score).toBe(24.6);
    expect(s.lost.idle).toBeCloseTo(1.9);
    expect(s.score + s.lost.skipped + s.lost.wrong + s.lost.penalty + s.lost.idle).toBeCloseTo(75);
    expect(markFlow(s).map((x) => x.key)).toEqual(['max', 'skipped', 'wrong', 'penalty', 'idle', 'score']);
    for (const step of markFlow(s).slice(1, -1)) expect(step.after).toBeGreaterThanOrEqual(s.score - 1e-9);
  });
  it('allowed only 8 free questions in 2025 and 2026', () => {
    expect(overall({ sections: mock, pattern: '2026' }, xat).score).toBe(24.2);
  });
  it.each([[12, 63], [13, 61.9], [0, 75]])('with %i left and the rest right gives %f', (left, score) => {
    expect(overall({ sections: [part('verbal', 26, 26 - left, 0), part('decision', 21, 21, 0), part('quant', 28, 28, 0)] }, xat).score).toBe(score);
  });
  it('takes nothing for blanks when only some sections were entered', () => {
    expect(overall({ sections: [part('verbal', 26, 5, 0)] }, xat).score).toBe(5);
  });
  it('never counts General Knowledge, and takes nothing for wrong answers there', () => {
    const more = [...mock.slice(0, 3), part('gk', 20, 20, 0)];
    expect(overall({ sections: more }, xat)).toEqual(overall({ sections: mock }, xat));
    expect(countedSections({ sections: more }, xat)).toHaveLength(3);
    expect(overall({ sections: [part('gk', 20, 8, 10)] }, xat)).toMatchObject({ score: 8, max: 20 });
    expect(areas(samples.xat, xat).some((a) => a.sectionId === 'gk')).toBe(false);
    expect(topicAreas([samples.xat], xat, true).every((a) => a.sectionId === 'gk')).toBe(true);
    expect(priorities([samples.xat], xat).some((p) => p.sectionId === 'gk')).toBe(false);
  });
  it('gives an exact score from right and wrong', () => {
    expect(oneMarking(xat)).toEqual({ correct: 1, wrong: -0.25 });
    expect(scoreDoubt(samples.xat, xat)).toBeNull();
  });
  it('works out right and wrong from a total that already has the skip penalty in it', () => {
    const d = { ...emptyDraft(xat), date: day, scope: 'overall' as const, method: 'marks' as const };
    d.sections[OVERALL] = { ...d.sections[OVERALL], marks: '24.6', attempted: '44' };
    const { sections, errors } = readDraft(d, xat, day);
    expect(errors).toEqual({});
    expect(sections[0]).toMatchObject({ total: 75, right: 30, wrong: 14 });
    expect(overall({ sections }, xat).score).toBe(24.6);
  });
  it('counts a smaller skip penalty in what-if and in the way to a target', () => {
    const r = result(xat, mock.slice(0, 3));
    const score = overall(r, xat);
    const list = areas(r, xat);
    const quant = list.find((a) => a.id === 'quant')!;
    // Everything in Quant right: +18 marks, 0.75 of penalties back, and 15 fewer left: 31 → 16, so 1.5 less off.
    expect(improvedBy(score, list, { quant: quant.total }, xat)).toBeCloseTo(18 + 0.75 + 1.5);
    const after = overall({ sections: [mock[0], mock[1], part('quant', 28, 28, 0)] }, xat).score;
    expect(score.score + improvedBy(score, list, { quant: quant.total }, xat)).toBeCloseTo(after);
    const gainOf = (right: Record<string, number>) => improvedBy(score, list, right, xat);
    const route = routeToTarget(list, 5, gainOf);
    expect(route.covered).toBeGreaterThanOrEqual(5);
    expect(route.steps.reduce((n, s) => n + s.gain, 0)).toBeCloseTo(route.covered);
  });
  it('says what leaving too many cost', () => {
    expect(diagnose(result(xat, [part('verbal', 26, 10, 1), part('decision', 21, 8, 1), part('quant', 28, 9, 1)]), xat).detail).toContain('Leaving more than 12 questions took away another 3.3.');
  });
  it('judges time by a balanced split, since the sections share one clock', () => {
    const verbal = xat.sections[0];
    expect(timeAdvice(part('verbal', 26, 11, 5, { minutes: 70 }), verbal, xat)).toBe('70 minutes here, against about 57 in a balanced split of 170. The other sections paid for it.');
    expect(timeAdvice(part('gk', 20, 8, 6, { minutes: 6 }), xat.sections[3], xat)).toContain('4 minutes of 10 unused');
  });
  it('knows a blind guess among five options breaks even', () => {
    expect(breakEven(xat.guess!.marking)).toBeCloseTo(1 / 5);
  });
});

describe('CAT 2026, from five analyses that agree', () => {
  it('has 68 questions and 204 marks in 120 minutes', () => {
    expect(paper(cat)).toEqual([['VARC', 24, 72, 40], ['DILR', 22, 66, 40], ['QA', 22, 66, 40]]);
    expect([fullMarks(cat), minutesAllowed(OVERALL, cat)]).toEqual([204, 120]);
    expect(cat.sections.map((s) => s.groups!.reduce((n, g) => n + g.count, 0))).toEqual([24, 22, 22]);
  });
  it('had 66 questions in 2023', () => {
    const e = withPattern(cat, '2023');
    expect([e.sections.reduce((n, s) => n + s.questionCount, 0), fullMarks(e)]).toEqual([66, 198]);
  });
  it.each(['varc', 'dilr', 'qa'])('gives the lowest and highest score the answers allow in %s', (id) => {
    const { questionCount: total, groups } = cat.sections.find((s) => s.id === id)!;
    const [choice, typed] = groups!.map((g) => g.count);
    for (let right = 0; right <= total; right++)
      for (let wrong = 0; right + wrong <= total; wrong++) {
        // Every way to spread the answers over typed and multiple-choice questions.
        const all: number[] = [];
        for (let rt = 0; rt <= Math.min(right, typed); rt++)
          for (let wt = 0; wt <= Math.min(wrong, typed - rt); wt++) if (right - rt + (wrong - wt) <= choice) all.push(3 * right - (wrong - wt));
        const { low, high } = marksRange(id, { total, right, wrong }, cat);
        expect([low, high], `${right} right, ${wrong} wrong`).toEqual([Math.min(...all), Math.max(...all)]);
        const { score } = overall({ sections: [part(id, total, right, wrong)] }, cat);
        expect(score).toBeGreaterThanOrEqual(low - 1e-9);
        expect(score).toBeLessThanOrEqual(high + 1e-9);
      }
  });
  it('is exact once marks are entered, and explains every mark lost', () => {
    expect(scoreDoubt({ sections: [part('varc', 24, 13, 6)] }, cat)).toEqual({ low: 33, high: 39 });
    expect(scoreDoubt(samples.cat, cat)).toBeNull();
    const s = overall(samples.cat, cat);
    expect(s.score).toBe(68);
    // 27 skipped, 15 wrong: only the penalty is left to explain the rest.
    expect(s.lost.skipped).toBeCloseTo(81);
    expect(s.lost.wrong).toBeCloseTo(45);
    expect(s.lost.penalty).toBeCloseTo(10);
    expect(s.score + 81 + 45 + 10).toBe(204);
    const all = topicAreas([samples.cat], cat);
    expect(all.reduce((n, a) => n + a.lost, 0)).toBeCloseTo(136);
    expect(all.find((a) => a.id === 'cat-geometry')!.lost).toBeCloseTo(9 + 3 / 4);
  });
  it('refuses marks these answers cannot give', () => {
    const d = { ...emptyDraft(cat), date: day };
    d.sections.varc = { ...d.sections.varc, right: '13', wrong: '6', marks: '40' };
    expect(readDraft(d, cat, day).errors['varc.marks']).toBe('13 right and 6 wrong give 33 to 39 marks');
  });
  it('works out right answers from marks and attempts', () => {
    expect(rightRange('varc', 35, 19, 24, cat)).toMatchObject({ best: 13 });
  });
  it('knows a blind guess among four options breaks even', () => {
    expect(breakEven(cat.guess!.marking)).toBeCloseTo(1 / 4);
  });

  const key = Array.from({ length: 24 }, (_, i) => `${i + 1}. ${i < 18 ? 'ABCD'[i % 4] : 2134 + i}`).join('  ');
  it('marks typed answers, and gives the exact marks from the key', () => {
    // Three wrong options, two wrong typed answers, question 6 left out.
    const mine = key.replace('1. A', '1. B').replace('2. B', '2. A').replace('3. C', '3. D').replace('6. B', '').replace('2152', '2153').replace('2157', '1');
    const r = markAnswers(mine, key, 'varc', cat);
    if (!r.ok) throw new Error(r.error);
    const n = (o: string) => r.list.filter((m) => m.outcome === o).length;
    expect([n('right'), n('wrong'), n('skipped')]).toEqual([18, 5, 1]);
    expect(marksFromKey(r.list, cat.sections[0])).toBe(18 * 3 - 3);
  });
  it('does not guess the marks when the key can’t show which questions were typed', () => {
    const letters = Array.from({ length: 24 }, () => 'A').join('');
    const r = markAnswers(`B${letters.slice(1)}`, letters, 'varc', cat);
    expect(r.ok && marksFromKey(r.list, cat.sections[0])).toBeUndefined();
    expect(marksFromKey([{ outcome: 'wrong', key: 'A' }, { outcome: 'wrong', key: '7' }], ibpsCsaMains.sections[0])).toBeUndefined();
  });
  it('reads a question with no answer before the next number', () => {
    expect(readAnswers('1. 2. C 3. 2.5 4) 40 5. - 6. (B)', true)).toEqual({ ok: true, first: 1, list: [null, 'C', '2.5', '40', null, 'B'] });
  });
  it('gives exact marks from a sheet with a row for each question', () => {
    const rows = template('questions', cat).slice(0, 25);
    const filled = rows.map((r, i) => (i === 0 ? r : [r[0], r[1], '', i <= 18 ? (i <= 3 ? 'B' : 'A') : i === 19 ? '7' : '42', i <= 18 ? 'A' : '42']));
    const r = readSheet(toCsv(filled), cat);
    expect(r).toMatchObject({ ok: true, data: { sections: { varc: { total: 24, right: 20, wrong: 4, marks: 57 } } } });
  });
});

describe('percentiles and cut-offs', () => {
  it('reads a percentile off the straight line between known points', () => {
    const points = [[80, 40], [90, 52], [99, 86]] as const;
    expect([39, 40, 46, 52, 69, 200].map((m) => percentileFor(m, points))).toEqual([null, 80, 85, 90, 94.5, 99]);
  });
  it.each([xat, cat])('keeps $name’s estimates in order and inside what sites said', (exam) => {
    const { total, sections } = exam.percentiles!;
    for (const p of total) expect(p.marks >= p.low && p.marks <= p.high, String(p.percentile)).toBe(true);
    for (const list of [total.map((p): [number, number] => [p.percentile, p.marks]), ...Object.values(sections ?? {})])
      list.slice(1).forEach(([p, m], i) => expect(p > list[i][0] && m > list[i][1]).toBe(true));
  });
  it.each([xat, cat])('has a number for the total and every section in each row of $name', (exam) => {
    const { rows, categories, sections } = exam.calls!;
    for (const r of rows) {
      expect(Object.keys(r.needs)).toEqual(categories);
      for (const n of Object.values(r.needs)) expect(n).toHaveLength(sections.length + 1);
    }
  });
  it('matches the official notices', () => {
    const need = (exam: ExamConfig, name: string, category: string) => exam.calls!.rows.find((r) => r.name === name)!.needs[category];
    expect(need(cat, 'IIM Ahmedabad', 'General')).toEqual([95, 85, 85, 85]);
    expect(need(cat, 'IIM Calcutta', 'General')).toEqual([85, 80, 80, 75]);
    expect(need(cat, 'IIM Lucknow', 'NC-OBC')).toEqual([82, 77, 77, 77]);
    // XLRI prints total, QA, VALR, DM; ours follow the order of the sections.
    expect(need(xat, 'XLRI Human Resource Management', 'Female, non-engineer')).toEqual([87, 85, 80, 68]);
  });
  const of = (r: Result, exam: ExamConfig, category: string, name: string) => calls(r, exam, category).list.find((x) => x.name === name)!;
  it('uses the percentiles that were entered', () => {
    const bm = of(samples.xat, xat, 'Male, engineer', 'XLRI Business Management');
    expect(bm.short.map((x) => [x.name, x.value, x.need])).toEqual([['Total', 86.5, 96], ['Decisions', 71.4, 84]]);
    expect(bm.unknown).toEqual([]);
    expect(calls(samples.xat, xat, 'Male, engineer').estimated).toBe(false);
  });
  it('estimates from raw marks, and names only what is really short', () => {
    const r = calls(samples.cat, cat, 'General');
    expect(r.estimated).toBe(true);
    expect(r.list.find((x) => x.name === 'IIM Ahmedabad')!.short.map((x) => x.name)).toEqual(['DILR']);
    expect(r.list.find((x) => x.name === 'IIM Kozhikode')).toMatchObject({ short: [], unknown: [] });
  });
  it('says it can’t tell when marks are too low to estimate and little is asked', () => {
    const low = result(cat, [part('varc', 24, 4, 2, { marks: 10 }), part('dilr', 22, 3, 2, { marks: 7 }), part('qa', 22, 3, 2, { marks: 7 })]);
    expect(of(low, cat, 'General', 'IIM Ahmedabad').short).toHaveLength(4);
    expect(of(low, cat, 'ST', 'IIM Indore')).toMatchObject({ short: [], unknown: ['Total', 'VARC', 'DILR', 'QA'] });
  });
  it('never estimates from the scaled marks of a real scorecard', () => {
    const card = result(cat, [part('varc', 24, 0, 0, { basis: 'marks', marks: 40, percentile: 98 })], { kind: 'real' });
    expect(calls(card, cat, 'General').estimated).toBe(false);
    expect(of(card, cat, 'General', 'IIM Ahmedabad').unknown).toEqual(['Total', 'DILR', 'QA']);
  });
});

describe('the form and imports for both exams', () => {
  it.each([xat, cat])('keeps section percentiles through the form and a backup of $name', (exam) => {
    const r = { ...samples[exam.id], id: 'x', sections: samples[exam.id].sections.map((s, i) => (i === 0 ? { ...s, percentile: 91.25 } : s)) };
    expect(readDraft(draftFrom(r, exam), exam, day)).toMatchObject({ errors: {}, sections: r.sections });
    expect(readBackup(makeBackup({ results: [r], targets: {}, plans: [] }, new Date(0)), exams)).toMatchObject({ ok: true, skipped: 0, backup: { results: [r] } });
  });
  it('refuses a percentile above 100', () => {
    const d = { ...emptyDraft(cat), date: day };
    d.sections.qa = { ...d.sections.qa, right: '8', wrong: '4', percentile: '101' };
    expect(readDraft(d, cat, day).errors['qa.percentile']).toBe('Between 0 and 100');
  });
  it('reads sections and percentiles from a pasted table', () => {
    const page = 'Section\tScore\tCorrect\tIncorrect\tPercentile\nVARC\t35\t13\t6\t96.1\nDILR\t12\t5\t5\t80.4\nQA\t21\t8\t4\t95\nOverall\t68\t26\t15\t95.7';
    const r = readResultText(page, cat);
    expect(r).toMatchObject({ ok: true, data: { percentile: 95.7, sections: { varc: { right: 13, wrong: 6, marks: 35, percentile: 96.1 }, dilr: { percentile: 80.4 }, qa: { marks: 21, percentile: 95 } } } });
    const none = readResultText(page.split('\n').slice(0, 4).join('\n'), cat);
    expect(none.ok && none.data.percentile).toBeUndefined();
  });
  it('reads XAT sections under the names mock sites use', () => {
    const page = 'Section\tCorrect\tIncorrect\nVA & LR\t11\t5\nDecision Making\t9\t6\nQA & DI\t10\t3\nGeneral Knowledge\t8\t10';
    const r = readResultText(page, xat);
    expect(r.ok && Object.keys(r.data.sections)).toEqual(['verbal', 'decision', 'quant', 'gk']);
  });
  it.each([xat, cat])('reads its own spreadsheet of several mocks for $name', (exam) => {
    const head = mocksTemplate(exam)[0];
    const row = head.map((h) => (h === 'Name' ? 'Mock 1' : h === 'Date' ? '2026-12-01' : h.endsWith('right') ? '6' : h.endsWith('wrong') ? '2' : ''));
    const r = readMocks(toCsv([head, row]), exam);
    expect(r.ok && Object.keys(r.list[0].data.sections)).toEqual(exam.sections.map((s) => s.id));
  });
});

describe('plans and comparisons', () => {
  it('gives short revision for the last ten days before XAT, with no mock on the eve', () => {
    const prefs = { examDate: '2027-01-03', hoursPerDay: 3, daysPerWeek: 7 };
    const plan = buildPlan([samples.xat], xat, prefs, day, 1);
    expect(isShort(xat, prefs, day)).toBe(true);
    const days = plan.weeks.flatMap((w) => daysOf(plan, w, xat));
    expect(days.at(-1)!.date).toBe('2027-01-02');
    expect(days.at(-1)!.tasks.some((t) => t.kind === 'mock')).toBe(false);
    for (const w of plan.weeks) {
      const left = daysOf(plan, w, xat).length;
      const hours = w.items.reduce((n, x) => n + x.hours, 0) + w.mocks * 4 + w.reviseHours;
      expect(hours, w.start).toBeLessThanOrEqual(Math.max(5, left * 3));
    }
  });
  it.each([ibpsCsaMains, xat, cat])('never plans more hours than the days before $name allow', (exam) => {
    for (let left = 1; left <= 40; left++) {
      const plan = buildPlan([samples[exam.id]], exam, { examDate: addDays(day, left), hoursPerDay: 4, daysPerWeek: 7 }, day, 1);
      const last = daysOf(plan, plan.weeks.at(-1)!, exam);
      expect(last.at(-1)!.date <= addDays(day, left - 1), `${left} days`).toBe(true);
      if (last.length > 1) expect(last.at(-1)!.tasks.some((t) => t.kind === 'mock'), `${left} days`).toBe(false);
    }
  });
  it('compares General Knowledge but never says it holds you back', () => {
    const list = [1, 2, 3].map((n) => ({ ...samples.xat, id: String(n), createdAt: n, sections: samples.xat.sections.map((s) => (s.sectionId === 'gk' ? { ...s, right: 1, wrong: 1, topics: [] } : s)) }));
    expect(compare(list, xat).columns).toContain('GK');
    expect(insights(list, xat).some((x) => x.title.startsWith('GK'))).toBe(false);
  });
});

describe('tables in pictures of CAT and XAT results', () => {
  // Words as the text reader gave them, with their left edge. Rows are 95 apart and letters about 20 wide.
  const words = (rows: [string, number][][]): Word[] =>
    rows.flatMap((row, i) => row.map(([text, x0]) => ({ text, x0, x1: x0 + 22 * text.length, y0: 100 * i, y1: 100 * i + 34 })));
  const head: [string, number][] = [['Section', 94], ['Score', 576], ['Attempted', 829], ['Correct', 1131], ['Incorrect', 1369], ['Percentile', 1641], ['Time', 1933]];
  it('keeps the columns in place under a name as short as QA', () => {
    const page = pageText(words([head, [['VARC', 92], ['35/72', 576], ['19/24', 829], ['13', 1133], ['6', 1369], ['96.1', 1641], ['40:00', 1935]], [['QA', 94], ['21/66', 576], ['12/22', 829], ['8', 1133], ['4', 1369], ['95.2', 1641], ['39:10', 1935]], [['Overall', 94], ['68/204', 576], ['41/68', 829], ['26', 1133], ['15', 1369], ['95.7', 1641], ['1:59:10', 1935]]]), cat);
    expect(readResultText(page, cat)).toMatchObject({ ok: true, data: { percentile: 95.7, sections: { varc: { right: 13, wrong: 6, marks: 35, percentile: 96.1 }, qa: { right: 8, wrong: 4, marks: 21, percentile: 95.2, minutes: 39 } } } });
  });
  it('knows XAT’s names with or without spaces around the &', () => {
    const page = pageText(words([head, [['VA&LR', 92], ['9.75/26', 576], ['16/26', 829], ['11', 1133], ['5', 1369], ['85.2', 1641], ['68:00', 1935]], [['QA', 94], ['&', 152], ['DI', 187], ['9.25/28', 576], ['13/28', 829], ['10', 1133], ['3', 1369], ['88.9', 1641], ['52:00', 1935]], [['Overall', 94], ['24.6/75', 576], ['44175', 829], ['30', 1133], ['14', 1369], ['86.5', 1641], ['2:50:00', 1935]]]), xat);
    expect(page).toContain('44/75');
    expect(readResultText(page, xat)).toMatchObject({ ok: true, data: { percentile: 86.5, sections: { verbal: { right: 11, wrong: 5, percentile: 85.2 }, quant: { right: 10, wrong: 3, percentile: 88.9 } } } });
  });
});
