import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { ibpsCsaMains as exam } from '../src/config/exams/ibps-csa-mains';
import { sscCglTier1 } from '../src/config/exams/ssc-cgl-tier1';
import { samples } from '../src/config/sample';
import { makeBackup, readBackup } from '../src/engine/backup';
import { addDays } from '../src/engine/dates';
import { changePattern, draftFrom, emptyDraft, readDraft } from '../src/engine/draft';
import { areas, attemptOrder, breakEven, checkMinimums, diagnose, gainFrom, markFlow, routeToTarget, timeAdvice, topicAreas, trend } from '../src/engine/insights';
import { buildPlan, daysOf, planProgress, priorities, stepsOf, stepText } from '../src/engine/plan';
import { fullMarks, isNormalised, markingOf, marksOnly, marksRange, minutesAllowed, oneMarking, overall, rightRange, scoreDoubt, sectionMarks, withPattern } from '../src/engine/score';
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

describe('worked examples, by hand', () => {
  // Average question: Awareness 1.25, English 1, Reasoning 1.5, Quant 1.25. A wrong answer loses a quarter of that.
  const test: Result = { ...sample, sections: [['general-awareness', 16, 8], ['english', 24, 8], ['reasoning', 20, 4], ['quantitative-aptitude', 12, 4]].map(([id, right, wrong]) => ({ sectionId: String(id), total: 40, right: Number(right), wrong: Number(wrong), minutes: null, topics: [] })) };
  const by = Object.fromEntries(areas(test, exam).map((a) => [a.id, a]));
  it('scores each section with its own marks', () => {
    // 20 − 2.5, 24 − 2, 30 − 1.5, 15 − 1.25
    expect(test.sections.map((s) => overall({ sections: [s], pattern: '2026' }, exam).score)).toEqual([17.5, 22, 28.5, 13.75]);
    expect(overall(test, exam).score).toBe(81.75);
  });
  it('counts marks lost with each section’s own penalty', () => {
    expect(by.english.lost).toBe(8 * 1.25 + 8 * 1);
    expect(by.reasoning.lost).toBe(4 * 1.875 + 16 * 1.5);
    expect(Object.values(by).reduce((n, a) => n + a.lost, 0)).toBe(200 - 81.75);
  });
  it('values improvement by section: one skipped question turned right', () => {
    // Reasoning has 16 skipped and 4 wrong. One more right removes 1/20 of each: 1.5 + 0.2 × 0.375.
    expect(gainFrom(by.reasoning, 21)).toBeCloseTo(1.575);
    expect(gainFrom(by.english, 25)).toBeCloseTo(1 + 0.5 * 0.25);
  });
  it('closes a gap with those same values, and plans by them', () => {
    const { steps, covered } = routeToTarget(areas(test, exam), 10);
    expect(covered).toBeCloseTo(steps.reduce((n, s) => n + gainFrom(s.area, s.area.right + s.extra), 0));
    // Same misses in a section: a Reasoning question is worth 1.5 times an English one.
    const same = (id: string) => priorities([{ ...test, sections: [{ sectionId: id, total: 40, right: 20, wrong: 0, minutes: null, topics: [] }] }], exam);
    const stake = (id: string) => same(id).reduce((n, p) => n + p.stake / exam.sections.flatMap((s) => s.topics).find((t) => t.id === p.topicId)!.perPaper, 0) / same(id).length;
    expect(stake('reasoning') / stake('english')).toBeCloseTo(1.5);
  });
});

describe('facts and sources', () => {
  const about = exam.about!;
  it('gives every fact a source link and a date', () => {
    expect(about.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const key of [...about.facts.map((f) => f.source), ...about.estimates.flatMap((e) => e.sources)]) expect(about.sources[key]?.url, key).toMatch(/^https:/);
  });
  it('gives every topic a range, a method and a common mistake', () => {
    for (const t of exam.sections.flatMap((s) => s.topics)) for (const k of ['asked', 'learn', 'practise', 'timed', 'revise', 'mistake'] as const) expect(t[k], `${t.id} ${k}`).toBeTruthy();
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
  it('asks only for a timed set and a reread in the last days', () => {
    const p = buildPlan([sample], exam, { examDate: addDays(day, 3), hoursPerDay: 4, daysPerWeek: 6 }, day, 1);
    const [section] = exam.sections;
    expect(stepsOf(p, exam)).toEqual(['timed', 'revise']);
    expect(stepText('revise', section.topics[0], section, true)).toContain('Reread: RBI');
    expect(stepText('revise', section.topics[0], section)).toBe(section.topics[0].revise);
    expect(planProgress(p, exam).total).toBe(p.weeks[0].items.length * 2);
    const long = buildPlan([sample], exam, { examDate: addDays(day, 30), hoursPerDay: 4, daysPerWeek: 6 }, day, 1);
    expect(stepsOf(long, exam)).toHaveLength(4);
  });
  it('plans every day up to the exam: all hours placed, one mock a day at most, none on the last day', () => {
    for (const [left, hours, perWeek] of [[3, 4, 6], [24, 3, 6], [45, 1.5, 5], [10, 2, 7], [1, 2, 6]]) {
      const p = buildPlan([sample], exam, { examDate: addDays(day, left), hoursPerDay: hours, daysPerWeek: perWeek }, day, 1);
      const eve = addDays(day, left - 1);
      for (const w of p.weeks) {
        const days = daysOf(p, w, exam);
        const tasks = days.flatMap((d) => d.tasks);
        for (const x of w.items) expect(tasks.reduce((n, t) => n + (t.kind === 'topic' && t.topicId === x.topicId ? t.hours : 0), 0), x.topicId).toBeCloseTo(x.hours);
        expect(tasks.filter((t) => t.kind === 'mock')).toHaveLength(w.mocks);
        for (const d of days) {
          expect(d.date <= eve, `${d.date} is before the exam`).toBe(true);
          if (d.date === eve && left > 1) expect(d.tasks.some((t) => t.kind === 'mock')).toBe(false);
        }
      }
    }
  });
  it('spreads a topic over days, about two hours at a time', () => {
    const p = buildPlan([sample], exam, { examDate: addDays(day, 70), hoursPerDay: 4, daysPerWeek: 6 }, day, 1);
    const days = daysOf(p, p.weeks[0], exam);
    const topics = days.flatMap((d) => d.tasks.filter((t) => t.kind === 'topic'));
    // Three at most, and only to use up the week's last hours.
    expect(topics.filter((t) => t.hours > 2).length).toBeLessThanOrEqual(1);
    for (const t of topics) expect(t.hours).toBeLessThanOrEqual(3);
    const first = topics.filter((t) => t.topicId === p.weeks[0].items[0].topicId);
    expect(first.map((t) => t.steps)).toEqual([['learn', 'practise'], ['timed', 'revise']]);
  });
  it('orders question sets by the student’s own accuracy, then by how quick they are', () => {
    const reasoning = exam.sections.find((s) => s.id === 'reasoning')!;
    const ids = (list: { id: string }[]) => list.map((t) => t.id);
    const none = attemptOrder({ sectionId: 'reasoning', total: 40, right: 20, wrong: 5, minutes: null, topics: [] }, reasoning);
    expect(ids(none.last)).toEqual(['puzzles', 'seating']);
    expect(ids(none.first)).toContain('syllogism');
    const topics = [{ topicId: 'syllogism', right: 1, wrong: 3, skipped: 0 }, { topicId: 'critical', right: 6, wrong: 1, skipped: 0 }, { topicId: 'seating', right: 5, wrong: 0, skipped: 0 }, { topicId: 'coding', right: 1, wrong: 0, skipped: 3 }];
    const mine = attemptOrder({ sectionId: 'reasoning', total: 40, right: 13, wrong: 4, minutes: null, topics }, reasoning);
    expect(ids(mine.last)).toContain('syllogism'); // quick, but 1 of 4 right
    expect(ids(mine.first)).toContain('critical');
    expect(ids(mine.then)).toEqual(expect.arrayContaining(['seating', 'coding'])); // a long set even when sure; one answer proves nothing
  });
  it('gives time advice inside each section’s own limit', () => {
    const ga = exam.sections[0];
    const at = (minutes: number | null, right: number, wrong: number) => timeAdvice({ sectionId: ga.id, total: 40, right, wrong, minutes, topics: [] }, ga, exam);
    expect(at(15, 15, 5)).toBe('5 minutes of 20 unused. At your pace of 45 seconds each, that is 6 more questions.');
    expect(at(20, 12, 3)).toBe('You take 80 seconds a question. To attempt 25 in 20 minutes, aim for 48, or leave long sets sooner.');
    expect(at(20, 20, 6)).toContain('attempted enough');
    expect(at(null, 20, 6)).toBeNull();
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
    const d = { ...emptyDraft(exam), date: day };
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
  const everySection = {
    'general-awareness': { total: 40, right: 15, wrong: 8, marks: 16.25, minutes: 17 },
    english: { total: 40, right: 25, wrong: 6, marks: 23.5, minutes: 34 },
    reasoning: { total: 40, right: 20, wrong: 4, marks: 27.75, minutes: 35 },
    'quantitative-aptitude': { total: 40, right: 16, wrong: 5, marks: 18.5, minutes: 35 },
  };
  const table = [
    ['Section', 'Score', 'Attempted', 'Correct', 'Incorrect', 'Accuracy', 'Time'],
    ['General/ Financial Awareness', '16.25 / 50', '23/40', '15', '8', '65.2%', '16m 40s'],
    ['English Language', '23.5 / 40', '31/40', '25', '6', '80.6%', '34:00'],
    ['Reasoning Ability & Computer Aptitude', '27.75 / 60', '24/40', '20', '4', '83.3%', '35:00'],
    ['Quantitative Aptitude', '18.5 / 50', '21/40', '16', '5', '76.2%', '34m 50s'],
  ];
  it.each([
    ['a table copied with tabs', table.map((r) => r.join('\t')).join('\n')],
    ['a table copied one cell to a line', table.flat().join('\n')],
    ['a card for each section', table.slice(1).map((r) => `${r[0]}\nScore ${r[1]}\nCorrect ${r[3]}\nIncorrect ${r[4]}\nAttempted ${r[2]}\nTime taken ${r[6]}`).join('\n')],
  ])('reads every section from %s', (_, body) => {
    const r = readResultText(`My result\nYour Score 86 / 200\nCorrect 76/160\nIncorrect 23/160\nRank 1860 / 11200\n${body}`, exam);
    if (!r.ok) throw new Error(r.error);
    expect(r.data.sections).toEqual(everySection);
    expect(r.data).toMatchObject({ rank: 1860, notes: [] });
    expect(readDraft(fillDraft({ ...emptyDraft(exam), date: day }, r.data, exam), exam, day).errors).toEqual({});
  });
  it('says which sections it could not read, and never reads sections for SSC CGL', () => {
    expect(readResultText('Section\tCorrect\tWrong\nEnglish\t25\t6', exam)).toMatchObject({ ok: true, data: { sections: { english: { right: 25, wrong: 6 } }, notes: [expect.stringContaining('Only English')] } });
    expect(readResultText('English\nCorrect 20 Wrong 4 Attempted 24', sscCglTier1)).toMatchObject({ ok: true, data: { sections: { [OVERALL]: { right: 20, wrong: 4 } } } });
  });
  it('works out right and wrong from marks and attempts, and admits when several fit', () => {
    const d = { ...emptyDraft(exam), date: day, method: 'marks' as const };
    d.sections.reasoning = { ...d.sections.reasoning, marks: '27.75', attempted: '24' };
    d.sections.english = { ...d.sections.english, marks: '23.5', attempted: '31' };
    const { errors, sections } = readDraft(d, exam, day);
    expect(errors).toEqual({});
    expect(sections[0]).toEqual({ sectionId: 'english', total: 40, right: 25, wrong: 6, marks: 23.5, minutes: null, topics: [] });
    expect(sections[1]).toMatchObject({ basis: 'attempts', marks: 27.75 });
    const range = rightRange('reasoning', 27.75, 24, 40, exam)!;
    expect(range.from).toBeLessThanOrEqual(20);
    expect(range.to).toBeGreaterThanOrEqual(20);
    expect(sections[1].right).toBe(range.best);
    d.sections.reasoning.marks = '55';
    expect(readDraft(d, exam, day).errors['reasoning.marks']).toContain("isn't possible");
  });
  it('takes a scorecard with only marks, and invents nothing from it', () => {
    const d = { ...emptyDraft(exam), date: day, kind: 'real' as const, method: 'only' as const };
    for (const [id, marks] of [['general-awareness', '16.25'], ['english', '23.5'], ['reasoning', '27.75'], ['quantitative-aptitude', '18.5']]) d.sections[id] = { ...d.sections[id], marks };
    const { errors, sections, fields } = readDraft(d, exam, day);
    expect(errors).toEqual({});
    const card: Result = { ...fields, sections, id: 'card', createdAt: 1 };
    expect([marksOnly(card), isNormalised(card, exam), isNormalised({ ...card, kind: 'mock' }, exam)]).toEqual([true, true, false]);
    expect(overall(card, exam)).toMatchObject({ score: 86, max: 200 });
    expect(areas(card, exam)).toEqual([]);
    expect(priorities([card], exam)).toEqual([]);
    expect(trend([card], exam)[0]).toMatchObject({ percent: 0.43, accuracy: null });
    expect(checkMinimums(card, exam, { english: 25 })[0].margin).toBe(-1.5);
    expect(readDraft(draftFrom(card, exam), exam, day).sections).toEqual(sections);
    expect(readBackup(makeBackup({ results: [card], targets: {}, plans: [] }, new Date(0)), exams)).toMatchObject({ ok: true, skipped: 0, backup: { results: [card] } });
    d.sections.english.marks = '41';
    expect(readDraft(d, exam, day).errors['english.marks']).toBe('This section has 40 marks');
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
