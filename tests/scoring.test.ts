import { describe, expect, it } from 'vitest';
import { buildPaper } from '../src/engine/paper';
import { scoreSession } from '../src/engine/scoring';
import { createSession, sessionReducer, type SessionAction } from '../src/engine/session';
import type { Session } from '../src/engine/types';
import { makeBank, testExam } from './helpers';

function run(s: Session, ...actions: SessionAction[]) {
  return actions.reduce(sessionReducer, s);
}

/** Answers the current section: `picks[i]` is an option index or null to skip. */
function answerSection(s: Session, picks: (number | null)[]): Session {
  for (const p of picks) {
    s = p === null ? run(s, { type: 'save-next' }) : run(s, { type: 'select', option: p }, { type: 'save-next' });
  }
  return s;
}

const marking = testExam.marking;

describe('scoring', () => {
  const fresh = () => createSession(buildPaper(testExam, makeBank(4)), 'x', 0);

  it('scores an untouched paper as zero with everything skipped', () => {
    const r = scoreSession(fresh(), marking);
    expect(r.overall).toMatchObject({ correct: 0, wrong: 0, skipped: 12, total: 12, score: 0, maxScore: 24, accuracy: 0 });
  });

  it('gives +2 per correct answer', () => {
    const r = scoreSession(answerSection(fresh(), [0, 0, 0, 0]), marking);
    expect(r.sections[0]).toMatchObject({ correct: 4, wrong: 0, skipped: 0, score: 8, accuracy: 1 });
    expect(r.overall.score).toBe(8);
  });

  it('gives -0.5 per wrong answer and allows a negative total', () => {
    const r = scoreSession(answerSection(fresh(), [1, 2, 3, 1]), marking);
    expect(r.sections[0]).toMatchObject({ correct: 0, wrong: 4, score: -2, accuracy: 0 });
  });

  it('scores a mixed section', () => {
    const r = scoreSession(answerSection(fresh(), [0, 1, null, 0]), marking);
    expect(r.sections[0]).toMatchObject({ correct: 2, wrong: 1, skipped: 1, score: 3.5 });
    expect(r.sections[0].accuracy).toBeCloseTo(2 / 3);
  });

  it('counts answered-and-marked questions, but not marked-only ones', () => {
    let s = fresh();
    s = run(s, { type: 'select', option: 0 }, { type: 'mark-next' }); // answered + marked
    s = run(s, { type: 'mark-next' }); // marked, no answer
    const r = scoreSession(s, marking);
    expect(r.sections[0]).toMatchObject({ correct: 1, skipped: 3, score: 2 });
  });

  it('ignores an option that was picked but never saved', () => {
    const s = run(fresh(), { type: 'select', option: 0 });
    expect(scoreSession(s, marking).overall.correct).toBe(0);
  });

  it('works with any question count, including uneven sections', () => {
    const bank = [...makeBank(3).filter((q) => q.section === 'a'), ...makeBank(7).filter((q) => q.section === 'b')];
    const s = createSession(buildPaper(testExam, bank), 'x', 0);
    const r = scoreSession(s, marking);
    expect(r.sections.map((x) => x.total)).toEqual([3, 7]); // empty section C is left out
    expect(r.overall.maxScore).toBe(20);
  });

  it('caps a section at its configured question count', () => {
    const paper = buildPaper(testExam, makeBank(30));
    expect(paper.sections.every((sec) => sec.questionIds.length === 25)).toBe(true);
  });
});
