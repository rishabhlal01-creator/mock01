import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { sscCglTier1 as exam } from '../src/config/exams/ssc-cgl-tier1';
import { samples } from '../src/config/sample';
import { draftFrom, emptyDraft, readDraft, today, type Draft } from '../src/engine/draft';
import { areas, breakEven, diagnose, gainFrom, guessNet, markFlow, routeToTarget, sectionTotals, topicAreas, topicMap, trend } from '../src/engine/insights';
import { fromMarks, overall } from '../src/engine/score';
import { OVERALL, type Result } from '../src/engine/types';

const sampleResult = samples[exam.id];
const m = exam.sections[0].marking;
const make = (over: Partial<Result>): Result => ({ ...sampleResult, id: 'x', guesses: null, ...over });
const whole = (right: number, wrong: number, minutes: number | null = null, total = 100) =>
  make({ sections: [{ sectionId: OVERALL, total, right, wrong, minutes, topics: [] }] });

describe('exam config', () => {
  it.each(exams)('$name: topic estimates add up to each section, and ids are unique', (e) => {
    for (const s of e.sections) expect(s.topics.reduce((n, t) => n + t.perPaper, 0), s.id).toBe(s.questionCount);
    const ids = e.sections.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of e.sections.flatMap((s) => s.topics)) expect(t.tip.length, t.id).toBeGreaterThan(20);
  });
});

describe('scoring', () => {
  it('adds up right, wrong and skipped with negative marking', () => {
    expect(overall(whole(60, 20), exam)).toMatchObject({ score: 110, max: 200, skipped: 20, accuracy: 0.75, attemptRate: 0.8 });
    expect(overall(whole(0, 10), exam).score).toBe(-5);
  });
  it('knows total time only when every section has it', () => {
    expect(overall(sampleResult, exam).minutes).toBe(50);
    expect(overall({ sections: [...sampleResult.sections.slice(1), { ...sampleResult.sections[0], minutes: null }] }, exam).minutes).toBeNull();
  });
  it('recovers right and wrong from marks and attempts, for every possible pair', () => {
    for (let right = 0; right <= 25; right++)
      for (let wrong = 0; right + wrong <= 25; wrong++)
        expect(fromMarks(right * 2 - wrong * 0.5, right + wrong, m)).toEqual({ right, wrong });
  });
  it('refuses marks that no set of answers can give', () => {
    expect(fromMarks(41, 20, m)).toBeNull();
    expect(fromMarks(33, 20, m)).toBeNull();
  });
});

describe('diagnosis', () => {
  it('sees careful students who leave marks behind, with time to spare', () => {
    const d = diagnose(whole(55, 0, 45), exam);
    expect(d.profile).toBe('careful');
    expect(d.detail).toContain('45 questions');
    expect(d.detail).toContain('15 minutes left');
  });
  it.each([
    [90, 5, 'strong'],
    [55, 40, 'rushed'],
    [25, 25, 'basics'],
    [65, 18, 'accuracy'],
    [0, 0, 'basics'],
  ])('%i right, %i wrong → %s', (right, wrong, profile) => {
    expect(diagnose(whole(right, wrong), exam).profile).toBe(profile);
  });
});

describe('where marks went', () => {
  it('steps from full marks down to exactly the score', () => {
    const s = overall(sampleResult, exam);
    const flow = markFlow(s);
    expect(flow[0].after).toBe(200);
    expect(flow.at(-1)!.amount).toBe(s.score);
    expect(flow.slice(0, 4).reduce((n, x) => n + x.amount, 0)).toBe(s.score);
  });
  it('areas account for every lost mark', () => {
    const s = overall(sampleResult, exam);
    expect(areas(sampleResult, exam).reduce((n, a) => n + a.lost, 0)).toBe(s.max - s.score);
  });
  it('uses the section itself where topics are missing', () => {
    const r = make({ sections: sampleResult.sections.map((s, i) => (i === 2 ? { ...s, topics: [] } : s)) });
    const list = areas(r, exam);
    expect(list.some((a) => a.id === 'quantitative-aptitude')).toBe(true);
    expect(list.some((a) => a.id === 'geometry')).toBe(false);
  });
});

describe('topics', () => {
  it('ranks by marks lost', () => {
    const list = topicAreas([sampleResult], exam);
    expect(list.map((a) => a.lost)).toEqual([...list.map((a) => a.lost)].sort((a, b) => b - a));
    expect(list[0]).toMatchObject({ lost: 7 });
  });
  it('sorts topics into the map by weakness and frequency', () => {
    const map = topicMap(topicAreas([sampleResult], exam));
    expect(map.fix.map((a) => a.id)).toContain('geometry');
    expect(map.later.map((a) => a.id)).toContain('ranking');
    // One miss in a single paper may be a slip, so it is only watched.
    expect(map.later.map((a) => a.id)).toContain('algebra');
    for (const a of map.fix) expect(a.wrong + a.skipped, a.id).toBeGreaterThanOrEqual(2);
    expect(map.keep.map((a) => a.id)).toContain('cloze');
    expect(Object.values(map).flat()).toHaveLength(48);
  });
  it('leaves topics off the map when only mistakes were entered', () => {
    const r = make({ sections: [{ sectionId: 'reasoning', total: 25, right: 20, wrong: 5, minutes: null, topics: [{ topicId: 'series', right: 0, wrong: 3, skipped: 0 }] }] });
    expect(Object.values(topicMap(topicAreas([r], exam))).flat()).toEqual([]);
    expect(areas(r, exam)[0]).toMatchObject({ id: 'series', lost: 7.5 });
    // The two wrong answers without a topic are still counted.
    expect(areas(r, exam)[1]).toMatchObject({ name: 'Reasoning, topic not given', wrong: 2, lost: 5 });
  });
  it('adds a topic up across tests', () => {
    const a = topicAreas([sampleResult, sampleResult], exam).find((x) => x.id === 'geometry')!;
    expect(a).toMatchObject({ right: 0, wrong: 2, skipped: 4, total: 6 });
  });
});

describe('gap, what-if and guesses', () => {
  const list = areas(sampleResult, exam);
  it('gains exactly the lost marks when everything becomes right, and nothing when unchanged', () => {
    for (const a of list) {
      expect(gainFrom(a, a.total), a.id).toBeCloseTo(a.lost);
      expect(gainFrom(a, a.right), a.id).toBeCloseTo(0);
    }
  });
  it('finds a route that closes the gap without asking for more than half of any area', () => {
    const { steps, covered } = routeToTarget(list, 20);
    expect(covered).toBeGreaterThanOrEqual(20);
    for (const s of steps) expect(s.extra).toBeLessThanOrEqual(Math.ceil((s.area.wrong + s.area.skipped) / 2));
    expect(steps.reduce((n, s) => n + s.gain, 0)).toBeCloseTo(covered);
  });
  it('is honest when a target is out of reach', () => {
    expect(routeToTarget(list, 1000).covered).toBeLessThan(1000);
  });
  it('breaks even at one right guess in five', () => {
    expect(breakEven(m)).toBeCloseTo(0.2);
    expect(guessNet({ total: 5, right: 1 }, m)).toBe(0);
    expect(guessNet({ total: 9, right: 3 }, m)).toBe(3);
  });
});

describe('progress', () => {
  it('orders by test date, not by when it was entered', () => {
    const t = trend([make({ id: 'late', date: '2026-03-01', createdAt: 1 }), make({ id: 'early', date: '2026-02-01', createdAt: 2 })], exam);
    expect(t.map((p) => p.id)).toEqual(['early', 'late']);
  });
  it('totals sections and leaves out overall-only tests', () => {
    const t = sectionTotals([sampleResult, sampleResult, whole(50, 10)], exam);
    expect(t).toHaveLength(4);
    expect(t[0].score).toMatchObject({ total: 50, right: 38 });
  });
});

describe('the form', () => {
  const day = '2026-06-01';
  const fill = (over: Partial<Draft> = {}): Draft => {
    const d = { ...emptyDraft(exam), date: day, ...over };
    d.sections = { ...d.sections, reasoning: { ...d.sections.reasoning, right: '20', wrong: '3', minutes: '14' } };
    return d;
  };
  const read = (d: Draft) => readDraft(d, exam, day);

  it('treats blank sections as not part of the test', () => {
    const { errors, sections } = read(fill());
    expect(errors).toEqual({});
    expect(sections).toEqual([{ sectionId: 'reasoning', total: 25, right: 20, wrong: 3, minutes: 14, topics: [] }]);
  });
  it('asks for something when everything is blank', () => {
    expect(read({ ...emptyDraft(exam), date: day }).errors.sections).toBeDefined();
  });
  it('accepts marks and attempts instead of counts', () => {
    const d = fill({ method: 'marks' });
    d.sections.reasoning = { ...d.sections.reasoning, marks: '38.5', attempted: '23' };
    expect(read(d).sections[0]).toMatchObject({ right: 20, wrong: 3 });
    d.sections.reasoning.marks = '39';
    expect(read(d).errors['reasoning.marks']).toContain("isn't possible");
  });
  it('accepts overall totals only, as some platforms show', () => {
    const d = fill({ scope: 'overall' });
    d.sections[OVERALL] = { ...d.sections[OVERALL], right: '55', wrong: '0' };
    expect(read(d).sections).toEqual([{ sectionId: OVERALL, total: 100, right: 55, wrong: 0, minutes: null, topics: [] }]);
  });
  it('catches impossible numbers', () => {
    const d = fill({ rank: '50', takers: '10', percentile: '101', date: '2026-06-02', guessed: '9', guessedRight: '1' });
    d.sections.english = { ...d.sections.english, right: '20', wrong: '9' };
    d.sections['general-awareness'] = { ...d.sections['general-awareness'], right: '2.5', wrong: 'abc' };
    expect(Object.keys(read(d).errors).sort()).toEqual(['date', 'english.wrong', 'general-awareness.right', 'general-awareness.wrong', 'percentile', 'rank'].sort());
  });
  it('checks guesses against right and wrong answers', () => {
    expect(read(fill({ guessed: '9', guessedRight: '1' })).errors.guessed).toBeDefined();
    expect(read(fill({ guessed: '4', guessedRight: '2' })).errors).toEqual({});
    expect(read(fill({ guessed: '4' })).errors.guessedRight).toBeDefined();
  });
  it('stops topics from adding up to more than the section', () => {
    expect(read(fill({ topics: { series: { right: '', wrong: '4', skipped: '' } } })).errors['topics.reasoning']).toContain('4 wrong');
    expect(read(fill({ topics: { series: { right: '', wrong: '3', skipped: '' } } })).errors).toEqual({});
  });
  it('round-trips a saved result through the form', () => {
    const { errors, sections, fields } = readDraft(draftFrom(sampleResult, exam), exam, day);
    expect(errors).toEqual({});
    expect({ ...fields, sections, id: 'sample', createdAt: 0 }).toEqual(sampleResult);
  });
  it('uses the local calendar day', () => {
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});
