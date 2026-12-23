import { describe, expect, it } from 'vitest';
import { exams } from '../src/config/exams';
import { validateQuestions } from '../src/engine/validate';
import topics from '../src/data/topics/ssc-cgl-tier1.json';
import { makeBank, testExam } from './helpers';

describe('question banks', () => {
  for (const { config, loadQuestions } of exams) {
    it(`${config.name}: every question is valid`, async () => {
      expect(validateQuestions(config, await loadQuestions())).toEqual([]);
    });

    it(`${config.name}: every section has questions`, async () => {
      const qs = await loadQuestions();
      for (const s of config.sections) expect(qs.some((q) => q.section === s.id)).toBe(true);
    });
  }

  it('SSC CGL Tier 1: every topic has practice advice', async () => {
    const qs = await exams[0].loadQuestions();
    for (const q of qs) expect(topics, q.topic).toHaveProperty([q.topic]);
  });
});

describe('sample answers are correct', () => {
  // Recompute every Reasoning and Quant answer instead of trusting the JSON.
  const byId = async () => Object.fromEntries((await exams[0].loadQuestions()).map((q) => [q.id, q]));
  const correct = (q: { options: string[]; answer: number }) => q.options[q.answer];

  it('reasoning', async () => {
    const q = await byId();
    expect(correct(q['cgl1-rea-001'])).toBe(String(9 ** 2 + 1));
    let t = 63;
    expect(correct(q['cgl1-rea-002'])).toBe(String((t = t * 2 + 1)));
    const shift = (w: string) => [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + 2) % 26) + 65)).join('');
    expect(shift('BOOK')).toBe('DQQM');
    expect(correct(q['cgl1-rea-003'])).toBe(shift('WORD'));
    // North 5, east 3, south 9 → (3, −4)
    const [x, y] = [3, 5 - 9];
    expect(correct(q['cgl1-rea-005'])).toBe(`${Math.hypot(x, y)} km, South-East`);
  });

  it('quantitative aptitude', async () => {
    const q = await byId();
    expect(Math.round((1.2 * 0.8 - 1) * 100)).toBe(-4);
    expect(correct(q['cgl1-qa-001'])).toBe('4% decrease');
    expect(correct(q['cgl1-qa-002'])).toBe(`${((920 - 800) / 800) * 100}%`);
    expect(correct(q['cgl1-qa-003'])).toBe(`${1 / (1 / 12 + 1 / 18)} days`.replace('7.199999999999999', '7.2'));
    const ci = Math.round(10000 * 1.1 ** 2 - 10000);
    expect(correct(q['cgl1-qa-004'])).toBe(`₹${ci.toLocaleString('en-IN')}`);
    const xv = (5 + Math.sqrt(21)) / 2; // a root of x + 1/x = 5
    expect(correct(q['cgl1-qa-005'])).toBe(String(Math.round(xv ** 2 + 1 / xv ** 2)));
  });
});

describe('validateQuestions', () => {
  it('accepts a good bank', () => {
    expect(validateQuestions(testExam, makeBank(2))).toEqual([]);
  });

  it('reports each kind of problem', () => {
    const [good] = makeBank(1);
    const errors = validateQuestions(testExam, [
      good,
      { ...good }, // duplicate id
      { ...good, id: 'x1', section: 'nope' },
      { ...good, id: 'x2', answer: 4 },
      { ...good, id: 'x3', options: ['only one'] },
      { ...good, id: 'x4', difficulty: 'tricky' },
      { ...good, id: 'x5', topic: '' },
      { ...good, id: 'x6', options: ['same', 'same'], answer: 0 },
    ]);
    expect(errors).toHaveLength(7);
    expect(errors.join('\n')).toMatch(/duplicate/);
    expect(errors.join('\n')).toMatch(/"x1": "section"/);
    expect(errors.join('\n')).toMatch(/"x2": "answer"/);
  });
});
