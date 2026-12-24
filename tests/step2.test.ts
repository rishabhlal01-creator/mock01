import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { sscCglTier1 as exam } from '../src/config/exams/ssc-cgl-tier1';
import { samples } from '../src/config/sample';
import { makeBackup, readBackup } from '../src/engine/backup';
import { addDays, daysBetween, isDate } from '../src/engine/dates';
import { emptyDraft, readDraft } from '../src/engine/draft';
import { buildPlan, currentWeek, planProgress, priorities, STEPS, weeksUntil, type StudyPlan } from '../src/engine/plan';
import { movers, platforms, sectionLines } from '../src/engine/progress';
import { OVERALL, type Result } from '../src/engine/types';
import { markAnswers, readAnswers } from '../src/importers/answers';
import { readCells, readSheet, template, toCsv } from '../src/importers/sheet';
import { readResultText } from '../src/importers/text';
import { fillDraft, type ImportResult } from '../src/importers/types';

const sampleResult = samples[exam.id];
const day = '2026-06-01';
const make = (over: Partial<Result>): Result => ({ ...sampleResult, id: 'x', ...over });
const data = (r: ImportResult) => {
  if (!r.ok) throw new Error(r.error);
  return r.data;
};

describe('dates', () => {
  it('counts calendar days across months and leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-23', '2027-01-06')).toBe(14);
    expect([isDate('2026-02-30'), isDate('2026-02-28'), isDate('soon')]).toEqual([false, true, false]);
  });
});

describe('study plan', () => {
  const prefs = { examDate: addDays(day, 70), hoursPerDay: 3, daysPerWeek: 6 };
  const plan = buildPlan([sampleResult], exam, prefs, day, 1);
  const hours = (p: StudyPlan, id: string) => p.weeks.flatMap((w) => w.items).filter((x) => x.topicId === id).reduce((n, x) => n + x.hours, 0);

  it('ranks by marks at stake, so common weak topics beat rare ones', () => {
    const ids = priorities([sampleResult], exam).map((p) => p.topicId);
    expect(ids.indexOf('history')).toBeLessThan(ids.indexOf('ranking') === -1 ? Infinity : ids.indexOf('ranking'));
    expect(ids).toContain('geometry');
    expect(ids).not.toContain('cloze'); // 5 of 5 right
    expect(ids).not.toContain('percentage'); // rare, and right
  });
  it('uses the section average, and says so, when topics are missing', () => {
    const bare = make({ sections: sampleResult.sections.map((s) => ({ ...s, topics: [] })) });
    const list = priorities([bare], exam);
    expect(list.length).toBeGreaterThan(5);
    expect(list.every((p) => p.basis === 'section')).toBe(true);
  });
  it('shares untagged mistakes among the topics that were not named', () => {
    const one = make({ sections: [{ sectionId: 'reasoning', total: 25, right: 10, wrong: 10, minutes: null, topics: [{ topicId: 'syllogism', right: 0, wrong: 2, skipped: 0 }] }] });
    const list = priorities([one], exam);
    expect(list.length).toBeGreaterThan(5);
    // Fully wrong, but asked only about twice, so it sits near the top, not alone at it.
    expect(list.slice(0, 5).map((p) => p.topicId)).toContain('syllogism');
    expect(list.map((p) => p.topicId)).toContain('non-verbal');
  });
  it('has nothing to plan from totals alone', () => {
    expect(priorities([make({ sections: [{ sectionId: OVERALL, total: 100, right: 55, wrong: 0, minutes: null, topics: [] }] })], exam)).toEqual([]);
  });
  it('covers every week to the exam and ends with revision and mocks', () => {
    expect(plan.weeks).toHaveLength(10);
    expect(plan.weeks[0].start).toBe(day);
    expect(plan.weeks.at(-1)).toMatchObject({ kind: 'final', items: [] });
    expect(plan.weeks.at(-1)!.mocks).toBeGreaterThan(1);
    const early = buildPlan([sampleResult], exam, { ...prefs, examDate: addDays(day, 180), hoursPerDay: 6 }, day, 1);
    const idle = early.weeks.slice(0, -4).filter((w) => w.items.length === 0);
    expect(idle.length).toBeGreaterThan(0);
    for (const w of idle) expect(w.mocks).toBeLessThanOrEqual(2);
  });
  it('never plans more hours than the student has', () => {
    for (const [h, d] of [[0.5, 1], [1, 5], [3, 6], [10, 7]]) {
      const p = buildPlan([sampleResult], exam, { examDate: null, hoursPerDay: h, daysPerWeek: d }, day, 1);
      for (const w of p.weeks) expect(w.items.reduce((n, x) => n + x.hours, 0) + w.mocks * 2 + w.reviseHours).toBeLessThanOrEqual(Math.max(2, h * d + (w.kind === 'final' ? 3 : 0)));
    }
  });
  it('gives each topic its hours, or lists it as left out', () => {
    for (const p of plan.priorities) {
      if (plan.leftOut.includes(p.topicId)) expect(hours(plan, p.topicId)).toBe(0);
      else expect(hours(plan, p.topicId)).toBeLessThanOrEqual(p.hours);
    }
    const rushed = buildPlan([sampleResult], exam, { ...prefs, examDate: addDays(day, 10), hoursPerDay: 1 }, day, 1);
    expect(rushed.leftOut.length).toBeGreaterThan(0);
    expect(rushed.weeks[0].items[0].topicId).toBe(rushed.priorities[0].topicId);
  });
  it('spreads topics out: several a week, and no marathon on one', () => {
    for (const w of plan.weeks.filter((x) => x.kind === 'study').slice(0, -1)) {
      expect(w.items.length).toBeGreaterThanOrEqual(3);
      for (const x of w.items) expect(x.hours, x.topicId).toBeLessThanOrEqual(5);
    }
  });
  it('covers more topics by shortening them when time is short', () => {
    const three = buildPlan([sampleResult], exam, { examDate: addDays(day, 21), hoursPerDay: 2, daysPerWeek: 6 }, day, 1);
    expect(new Set(three.weeks.flatMap((w) => w.items.map((x) => x.topicId))).size).toBeGreaterThanOrEqual(5);
  });
  it('mixes sections within a week', () => {
    const first = plan.weeks[0].items.map((x) => plan.priorities.find((p) => p.topicId === x.topicId)!.sectionId);
    expect(new Set(first).size).toBeGreaterThan(1);
  });
  it('counts weeks sensibly', () => {
    expect([weeksUntil(day, null), weeksUntil(day, addDays(day, 1)), weeksUntil(day, addDays(day, 8)), weeksUntil(day, addDays(day, 900))]).toEqual([8, 1, 2, 26]);
    expect([currentWeek(plan, day), currentWeek(plan, addDays(day, 7)), currentWeek(plan, addDays(day, -1))]).toEqual([0, 1, -1]);
  });
  it('keeps half-done ticks and drops finished topics when updated', () => {
    const [a, b] = plan.weeks[0].items.map((x) => x.topicId);
    const ticked: StudyPlan = { ...plan, done: { [a]: [...STEPS], [b]: ['learn'] } };
    const next = buildPlan([sampleResult], exam, prefs, addDays(day, 7), 2, ticked);
    expect(next.finished).toEqual([a]);
    expect(hours(next, a)).toBe(0);
    expect(next.done).toEqual({ [b]: ['learn'] });
  });
  it('brings a finished topic back if a new result still shows it as weak', () => {
    const ticked: StudyPlan = { ...plan, done: { geometry: [...STEPS] } };
    const next = buildPlan([sampleResult, make({ id: 'new', createdAt: 5, date: day })], exam, prefs, day, 9, ticked);
    expect(next.finished).toEqual([]);
    expect(hours(next, 'geometry')).toBeGreaterThan(0);
    expect(next.done.geometry).toBeUndefined();
  });
  it('measures progress in steps', () => {
    const topics = new Set(plan.weeks.flatMap((w) => w.items.map((x) => x.topicId))).size;
    expect(planProgress({ ...plan, done: { geometry: ['learn', 'practise'] } }, exam)).toEqual({ done: 2, total: topics * 4 });
  });
});

describe('progress', () => {
  const better = make({ id: 'b', date: '2026-03-01', platform: 'sample', sections: sampleResult.sections.map((s) => ({ ...s, right: s.total, wrong: 0, topics: s.topics.map((t) => ({ topicId: t.topicId, right: t.right + t.wrong + t.skipped, wrong: 0, skipped: 0 })) })) });
  it('draws each section oldest first', () => {
    const [r] = sectionLines([better, sampleResult], exam);
    expect(r.points.map((p) => p.percent)).toEqual([0.73, 1]);
  });
  it('groups platforms whatever the capitals', () => {
    expect(platforms([sampleResult, better, make({ id: 'c', kind: 'real', platform: '' })], exam)).toMatchObject([{ name: 'Sample', tests: 2 }, { name: 'Real exam', tests: 1 }]);
  });
  it('reports only clear changes with enough questions behind them', () => {
    const { up, down } = movers([sampleResult, better], exam);
    expect(up.map((x) => x.topicId)).toContain('geometry');
    expect(up.map((x) => x.topicId)).not.toContain('ranking'); // one question each time
    expect(down).toEqual([]);
    expect(movers([sampleResult], exam)).toEqual({ up: [], down: [] });
  });
});

describe('reading a result page', () => {
  // The layout of a real result page, with labels above numbers.
  const page = `RESULT SUMMARY
Test Date: Oct 25, 2026
Your Score
55 / 100
Safe Score Range
66 / 100
Your Rank (Out of All)
4399
Out of 9786 Test Takers
You scored better than
55.06%ile
Score
55/100
Below Cutoff
Attempted
55/100
55.00%
Correct
55/100
55.00%
InCorrect
0/100
0.00%
Skipped
44/100
44.00%
Unseen
1/100
1.00%
Accuracy
100%
Total Time
56m
93.33%
Utilized Time
40m 58s
68.28%
Wasted Time
15m 2s`;
  it('finds everything the page shows', () => {
    expect(data(readResultText(page, exam))).toEqual({
      sections: { [OVERALL]: { total: 100, right: 55, wrong: 0, minutes: 41 } },
      rank: 4399,
      takers: 9786,
      percentile: 55.06,
      notes: [],
    });
  });
  it('reads numbers placed before their labels', () => {
    expect(data(readResultText('62 Correct 18 Wrong 20 Unattempted 80 Attempted', exam)).sections[OVERALL]).toMatchObject({ total: 100, right: 62, wrong: 18 });
  });
  it('reads one-line summaries and other wordings', () => {
    expect(data(readResultText('Attempted: 80, Right answers: 62, Wrong answers: 18. Time taken: 58:30. Rank 1,204 / 15,000', exam)).sections[OVERALL]).toMatchObject({ right: 62, wrong: 18, minutes: 59 });
    expect(data(readResultText('Rank 1,204 / 15,000 correct 5 incorrect 2 attempted 7', exam))).toMatchObject({ rank: 1204, takers: 15000 });
  });
  it('warns when numbers do not confirm each other, and refuses when there are none', () => {
    expect(data(readResultText('Correct 40 Incorrect 10', exam)).notes).toHaveLength(2);
    expect(readResultText('Congratulations! Keep going.', exam).ok).toBe(false);
    expect(readResultText('  ', exam).ok).toBe(false);
  });
});

describe('reading answers', () => {
  const list = (s: string) => {
    const r = readAnswers(s);
    return r.ok ? r.list.map((x) => x ?? '-').join('') : r.error;
  };
  it.each([
    ['ACBD-A', 'ACBD-A'],
    ['a c b d', 'ACBD'],
    ['1. A 2. C 3. 4. D', 'AC-D'],
    ['1-A\n2-B\n4-D', 'AB-D'],
    ['Q26) b  Q27) skipped  Q28) d', 'B-D'],
    ['1 A\n2 NA\n3 C', 'A-C'],
    ['1 3\n2 4\n3 1', 'CDA'],
    ['3412', 'CDAB'],
    ['(a), (b), (c)', 'ABC'],
  ])('%j → %s', (input, out) => expect(list(input)).toBe(out));
  it('explains what it cannot read', () => {
    expect(list('hello')).toContain('A to E');
    expect(list('1. A 3. B 2. C')).toContain('numbering');
    expect(list('')).toContain('Nothing');
  });
  it('marks a section against its key', () => {
    const key = 'ABCDA'.repeat(5);
    const r = markAnswers(`B-${key.slice(2)}`, key, 'english', exam);
    expect(r.ok && r.list.slice(0, 3).map((x) => x.outcome)).toEqual(['wrong', 'skipped', 'right']);
  });
  it('splits a whole test into sections by order', () => {
    const key = 'A'.repeat(100);
    const r = markAnswers(key, key, null, exam);
    expect(r.ok && [r.list[24].sectionId, r.list[25].sectionId, r.list[99].sectionId]).toEqual(['reasoning', 'general-awareness', 'english']);
  });
  it('points to the list that is wrong', () => {
    expect(markAnswers('A'.repeat(25), 'A'.repeat(24), 'english', exam)).toMatchObject({ ok: false, field: 'key' });
    expect(markAnswers('A'.repeat(24), 'A'.repeat(25), 'english', exam)).toMatchObject({ ok: false, field: 'yours' });
    expect(markAnswers('A'.repeat(25), `${'A'.repeat(24)}-`, 'english', exam)).toMatchObject({ ok: false, field: 'key', error: expect.stringContaining('Question 25') });
  });
});

describe('spreadsheets', () => {
  it('reads quotes, tabs and semicolons', () => {
    expect(readCells('a,"b, ""c""",d\r\n1,2,3')).toEqual([['a', 'b, "c"', 'd'], ['1', '2', '3']]);
    expect(readCells('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(readCells('\uFEFFa;b\n1;2')).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('refuses a blank template and accepts the same one filled in', () => {
    const rows = template('topics', exam);
    expect(readSheet(toCsv(rows), exam).ok).toBe(false);
    for (const s of sampleResult.sections) {
      const name = exam.sections.find((x) => x.id === s.sectionId)!;
      const whole = rows.find((r) => r[0] === name.name && r[1] === 'Whole section')!;
      [whole[2], whole[3], whole[4], whole[5]] = [s.right, s.wrong, s.total - s.right - s.wrong, s.minutes].map(String);
      for (const t of s.topics) {
        const r = rows.find((x) => x[1] === name.topics.find((c) => c.id === t.topicId)!.name)!;
        [r[2], r[3], r[4]] = [t.right, t.wrong, t.skipped].map(String);
      }
    }
    const imported = data(readSheet(toCsv(rows), exam));
    expect(imported.notes).toEqual([]);
    const { errors, sections } = readDraft(fillDraft({ ...emptyDraft(exam), date: day }, imported, exam), exam, day);
    expect(errors).toEqual({});
    expect(sections).toEqual(sampleResult.sections);
  });
  it('reads one row per question', () => {
    const csv = 'Section,Topic,Your answer,Correct answer\nQuant,Geometry,A,B\nMaths,Profit and loss,C,C\nquantitative aptitude,Algebra,,D\nQuant,Astrology,A,A';
    const d = data(readSheet(csv, exam));
    expect(d.sections['quantitative-aptitude']).toEqual({ total: 4, right: 2, wrong: 1 });
    expect(d.topics).toEqual({ geometry: { right: 0, wrong: 1, skipped: 0 }, 'profit-loss': { right: 1, wrong: 0, skipped: 0 }, algebra: { right: 0, wrong: 0, skipped: 1 } });
    expect(d.notes.join()).toContain('Astrology');
  });
  it('names the row that is wrong', () => {
    const head = 'Section,Topic,Right,Wrong,Skipped\n';
    expect(readSheet(`${head}History,x,1,1,1`, exam)).toMatchObject({ ok: false, error: expect.stringContaining('Row 2') });
    expect(readSheet(`${head}Quant,Algebra,1,two,1`, exam)).toMatchObject({ ok: false, error: expect.stringContaining('Row 2') });
    expect(readSheet('a,b\n1,2', exam)).toMatchObject({ ok: false, error: expect.stringContaining('headings') });
    expect(readSheet('PK\u0003\u0004', exam)).toMatchObject({ ok: false, error: expect.stringContaining('CSV') });
  });
});

describe('backup', () => {
  const plan = buildPlan([sampleResult], exam, { examDate: null, hoursPerDay: 2, daysPerWeek: 6 }, day, 1);
  const file = makeBackup({ results: [sampleResult], targets: { [exam.id]: 150 }, plans: [plan] }, new Date(0));
  it('restores exactly what was saved', () => {
    expect(readBackup(file, exams)).toEqual({ ok: true, skipped: 0, backup: { results: [sampleResult], targets: { [exam.id]: 150 }, plans: [plan] } });
  });
  it('refuses other files with a reason', () => {
    expect(readBackup('not json', exams)).toMatchObject({ ok: false });
    expect(readBackup('{"a":1}', exams)).toMatchObject({ ok: false });
    expect(readBackup(file.replace('"version": 2', '"version": 9'), exams)).toMatchObject({ ok: false, error: expect.stringContaining('newer') });
  });
  it('drops damaged results and plans but keeps the good ones', () => {
    const raw = JSON.parse(file);
    raw.results.push({ ...sampleResult, id: 'bad', sections: [{ ...sampleResult.sections[0], right: 99 }] }, null, 'x');
    raw.plans[0].weeks[0].items[0].topicId = '__proto__';
    expect(readBackup(JSON.stringify(raw), exams)).toMatchObject({ ok: true, skipped: 3, backup: { results: [{ id: 'sample' }], plans: [] } });
  });
  it('still reads backups from before there were several exams', () => {
    const old = JSON.stringify({ app: 'mock-analysis', version: 1, savedAt: '', results: [sampleResult], target: 150, plan });
    expect(readBackup(old, exams)).toEqual({ ok: true, skipped: 0, backup: { results: [sampleResult], targets: { [exam.id]: 150 }, plans: [plan] } });
  });
});
