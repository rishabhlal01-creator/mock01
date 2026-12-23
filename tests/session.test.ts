import { describe, expect, it } from 'vitest';
import { buildPaper, shuffle } from '../src/engine/paper';
import { createSession, currentQuestionId, paletteState, sectionSummary, sessionReducer, type SessionAction } from '../src/engine/session';
import type { Session } from '../src/engine/types';
import { MIN, makeBank, testExam } from './helpers';

const run = (s: Session, ...actions: SessionAction[]) => actions.reduce(sessionReducer, s);
const tick = (ms: number, now = 0): SessionAction => ({ type: 'tick', ms, now });
const fresh = (n = 4) => createSession(buildPaper(testExam, makeBank(n)), 'x', 0);

describe('timer', () => {
  it('starts each section with its full duration', () => {
    expect(fresh().sections.map((x) => x.remainingMs)).toEqual([15 * MIN, 15 * MIN, 15 * MIN]);
  });

  it('counts down only the active section', () => {
    const s = run(fresh(), tick(1000), tick(1000), tick(500));
    expect(s.sections[0].remainingMs).toBe(15 * MIN - 2500);
    expect(s.sections[1].remainingMs).toBe(15 * MIN);
  });

  it('adds time to the question on screen', () => {
    let s = run(fresh(), tick(3000), { type: 'go', index: 2 }, tick(5000));
    expect(s.responses['a-1'].timeMs).toBe(3000);
    expect(s.responses['a-3'].timeMs).toBe(5000);
    s = run(s, { type: 'go', index: 0 }, tick(1000));
    expect(s.responses['a-1'].timeMs).toBe(4000);
  });

  it('locks the section and moves to the next when time runs out', () => {
    const s = run(fresh(), tick(15 * MIN));
    expect(s.sections.map((x) => x.status)).toEqual(['locked', 'active', 'upcoming']);
    expect(s.sectionIndex).toBe(1);
    expect(s.questionIndex).toBe(0);
    expect(currentQuestionId(s)).toBe('b-1');
    expect(s.responses['b-1'].visited).toBe(true);
  });

  it('carries leftover time into the next section after a long gap', () => {
    const s = run(fresh(), tick(15 * MIN - 1000), tick(4000));
    expect(s.sectionIndex).toBe(1);
    expect(s.sections[1].remainingMs).toBe(15 * MIN - 3000);
  });

  it('runs through several sections in one large tick', () => {
    const s = run(fresh(), tick(31 * MIN));
    expect(s.sectionIndex).toBe(2);
    expect(s.sections[2].remainingMs).toBe(14 * MIN);
  });

  it('submits the test when the last section runs out', () => {
    const s = run(fresh(), tick(45 * MIN, 12345));
    expect(s.status).toBe('submitted');
    expect(s.submittedAt).toBe(12345);
    expect(s.sections.every((x) => x.status === 'locked' && x.remainingMs === 0)).toBe(true);
  });

  it('keeps saved answers when time runs out but drops an unsaved pick', () => {
    let s = run(fresh(), { type: 'select', option: 0 }, { type: 'save-next' }, { type: 'select', option: 2 });
    s = run(s, tick(15 * MIN));
    expect(s.responses['a-1'].selected).toBe(0);
    expect(s.responses['a-2'].selected).toBeNull();
  });

  it('ignores ticks after submission', () => {
    const s = run(fresh(), tick(45 * MIN));
    expect(run(s, tick(1000))).toBe(s);
  });

  it('resumes from a saved copy with the same time left', () => {
    const s = run(fresh(), tick(5 * MIN));
    const restored: Session = JSON.parse(JSON.stringify(s));
    expect(run(restored, tick(1000)).sections[0].remainingMs).toBe(10 * MIN - 1000);
  });
});

describe('section locking', () => {
  it('finishing a section early locks it and loses the unused time', () => {
    const s = run(fresh(), tick(MIN), { type: 'finish-section', now: 0 });
    expect(s.sections[0]).toEqual({ remainingMs: 14 * MIN, status: 'locked' });
    expect(s.sectionIndex).toBe(1);
  });

  it('never changes answers in a locked section', () => {
    let s = run(fresh(), { type: 'select', option: 1 }, { type: 'save-next' }, { type: 'finish-section', now: 0 });
    const lockedBefore = s.paper.sections[0].questionIds.map((id) => s.responses[id]);
    s = run(s, { type: 'select', option: 0 }, { type: 'save-next' }, { type: 'clear' }, { type: 'mark-next' }, { type: 'go', index: 0 });
    expect(s.paper.sections[0].questionIds.map((id) => s.responses[id])).toEqual(lockedBefore);
  });

  it('cannot navigate back into a locked section', () => {
    let s = run(fresh(), { type: 'finish-section', now: 0 });
    s = run(s, { type: 'prev' }, { type: 'go', index: -1 }, { type: 'go', index: 99 });
    expect(s.sectionIndex).toBe(1);
    expect(s.questionIndex).toBe(0);
  });

  it('submits after finishing the last section', () => {
    const s = run(fresh(), ...Array(3).fill({ type: 'finish-section', now: 7 }));
    expect(s.status).toBe('submitted');
  });

  it('ignores every action after submission', () => {
    const s = run(fresh(), ...Array(3).fill({ type: 'finish-section', now: 7 }));
    expect(run(s, { type: 'select', option: 0 }, { type: 'save-next' }, { type: 'finish-section', now: 9 })).toBe(s);
  });
});

describe('answering and navigation', () => {
  it('marks the first question visited on start', () => {
    const s = fresh();
    expect(paletteState(s.responses['a-1'])).toBe('not-answered');
    expect(paletteState(s.responses['a-2'])).toBe('not-visited');
  });

  it('Save & Next saves the pick and moves on', () => {
    const s = run(fresh(), { type: 'select', option: 2 }, { type: 'save-next' });
    expect(s.responses['a-1'].selected).toBe(2);
    expect(s.questionIndex).toBe(1);
    expect(paletteState(s.responses['a-1'])).toBe('answered');
  });

  it('Save & Next on the last question wraps to the first', () => {
    const s = run(fresh(), { type: 'go', index: 3 }, { type: 'save-next' });
    expect(s.questionIndex).toBe(0);
  });

  it('Mark for review saves the pick, marks it and moves on', () => {
    let s = run(fresh(), { type: 'select', option: 1 }, { type: 'mark-next' });
    expect(paletteState(s.responses['a-1'])).toBe('answered-marked');
    s = run(s, { type: 'mark-next' });
    expect(paletteState(s.responses['a-2'])).toBe('marked');
  });

  it('Save & Next on a marked question removes the mark', () => {
    const s = run(fresh(), { type: 'mark-next' }, { type: 'prev' }, { type: 'select', option: 0 }, { type: 'save-next' });
    expect(paletteState(s.responses['a-1'])).toBe('answered');
  });

  it('Clear removes the saved answer and the pick', () => {
    const s = run(fresh(), { type: 'select', option: 1 }, { type: 'save-next' }, { type: 'prev' }, { type: 'clear' });
    expect(s.responses['a-1'].selected).toBeNull();
    expect(s.draft).toBeNull();
  });

  it('moving away without saving drops the pick, like the real exam', () => {
    const s = run(fresh(), { type: 'select', option: 1 }, { type: 'go', index: 2 }, { type: 'go', index: 0 });
    expect(s.responses['a-1'].selected).toBeNull();
    expect(s.draft).toBeNull();
  });

  it('returning to a saved question shows its answer', () => {
    const s = run(fresh(), { type: 'select', option: 3 }, { type: 'save-next' }, { type: 'prev' });
    expect(s.draft).toBe(3);
  });

  it('rejects an option index that does not exist', () => {
    const s = fresh();
    expect(run(s, { type: 'select', option: 9 })).toBe(s);
  });

  it('summarises palette states for a section', () => {
    const s = run(fresh(), { type: 'select', option: 0 }, { type: 'save-next' }, { type: 'mark-next' });
    expect(sectionSummary(s, 0)).toEqual({ 'not-visited': 1, 'not-answered': 1, answered: 1, marked: 1, 'answered-marked': 0 });
  });
});

describe('paper', () => {
  it('keeps the correct answer when options are shuffled', () => {
    const exam = { ...testExam, shuffleOptions: true };
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const paper = buildPaper(exam, makeBank(5), random);
    for (const q of Object.values(paper.questions)) expect(q.options[q.answer]).toBe('right');
  });

  it('shuffle keeps every item', () => {
    expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
