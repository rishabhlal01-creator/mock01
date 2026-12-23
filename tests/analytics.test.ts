import { describe, expect, it } from 'vitest';
import { sectionStats, topicStats, trend, weakestTopics } from '../src/engine/analytics';
import { buildPaper } from '../src/engine/paper';
import { createSession, sessionReducer, type SessionAction } from '../src/engine/session';
import type { Session } from '../src/engine/types';
import { reportQuestionUrl } from '../src/lib/github';
import { makeBank, testExam } from './helpers';

const run = (s: Session, ...a: SessionAction[]) => a.reduce(sessionReducer, s);
const answer = (opt: number | null): SessionAction[] =>
  opt === null ? [{ type: 'save-next' }] : [{ type: 'select', option: opt }, { type: 'save-next' }];

/** makeBank(4): in each section, questions 1 and 3 are "Topic 0", 2 and 4 are "Topic 1". */
function attempt(id: string, createdAt: number, picksA: (number | null)[]): Session {
  let s = createSession(buildPaper(testExam, makeBank(4)), id, createdAt);
  s = run(s, { type: 'tick', ms: 4000, now: 0 }, ...picksA.flatMap(answer));
  return run(s, ...Array(3).fill({ type: 'finish-section', now: createdAt + 1 }));
}

describe('analytics', () => {
  // Section A: Q1 right, Q2 wrong, Q3 right, Q4 skipped
  const a1 = attempt('a1', 100, [0, 1, 0, null]);
  // Section A: all right
  const a2 = attempt('a2', 200, [0, 0, 0, 0]);

  it('tallies each topic per section', () => {
    const t = topicStats([a1]).find((x) => x.sectionId === 'a' && x.topic === 'Topic 1')!;
    expect(t).toMatchObject({ total: 2, correct: 0, wrong: 1, skipped: 1, accuracy: 0, mastery: 0 });
    const t0 = topicStats([a1]).find((x) => x.sectionId === 'a' && x.topic === 'Topic 0')!;
    expect(t0).toMatchObject({ total: 2, correct: 2, accuracy: 1, mastery: 1 });
  });

  it('counts time on the question it was spent on', () => {
    const t0 = topicStats([a1]).find((x) => x.sectionId === 'a' && x.topic === 'Topic 0')!;
    expect(t0.timeMs).toBe(4000);
    expect(t0.avgTimeMs).toBe(2000);
  });

  it('combines topics across attempts', () => {
    const t = topicStats([a1, a2]).find((x) => x.sectionId === 'a' && x.topic === 'Topic 1')!;
    expect(t).toMatchObject({ total: 4, correct: 2, wrong: 1, skipped: 1 });
    expect(t.accuracy).toBeCloseTo(2 / 3);
    expect(t.mastery).toBe(0.5);
  });

  it('ranks weakest topics and never lists a perfect one', () => {
    const weak = weakestTopics(topicStats([a1]));
    expect(weak.length).toBe(3);
    // Topic 1 in A has a wrong answer, so it beats the all-skipped topics
    expect(weak[0]).toMatchObject({ sectionId: 'a', topic: 'Topic 1' });
    expect(weak.every((t) => t.mastery < 1)).toBe(true);
    expect(weakestTopics(topicStats([a2])).some((t) => t.sectionId === 'a')).toBe(false);
  });

  it('returns no weak topics for a perfect paper', () => {
    let s = createSession(buildPaper(testExam, makeBank(1)), 'p', 0);
    for (let i = 0; i < 3; i++) s = run(s, ...answer(0), { type: 'finish-section', now: 1 });
    expect(weakestTopics(topicStats([s]))).toEqual([]);
  });

  it('adds up sections across attempts', () => {
    const [a] = sectionStats([a1, a2], testExam.marking);
    expect(a).toMatchObject({ id: 'a', total: 8, correct: 6, wrong: 1, skipped: 1, score: 11.5, maxScore: 16 });
    expect(a.accuracy).toBeCloseTo(6 / 7);
  });

  it('builds the score trend oldest first', () => {
    const t = trend([a2, a1], testExam.marking);
    expect(t.map((p) => p.attemptId)).toEqual(['a1', 'a2']);
    expect(t.map((p) => p.number)).toEqual([1, 2]);
    expect(t[0]).toMatchObject({ score: 3.5, maxScore: 24 });
    expect(t[1].percent).toBeCloseTo(8 / 24);
  });
});

describe('report question link', () => {
  it('opens a prefilled GitHub issue', () => {
    const [q] = makeBank(1);
    const url = new URL(reportQuestionUrl(q, 'Test exam', 'owner/repo'));
    expect(url.origin + url.pathname).toBe('https://github.com/owner/repo/issues/new');
    expect(url.searchParams.get('title')).toBe('Question report: a-1');
    const body = url.searchParams.get('body')!;
    expect(body).toContain('`a-1`');
    expect(body).toContain('A. right  ← marked correct');
    expect(body).toContain('B. wrong 1\n');
  });
});
