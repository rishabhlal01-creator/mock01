import { describe, expect, it } from 'vitest';
import { buildPaper } from '../src/engine/paper';
import { createSession, sessionReducer } from '../src/engine/session';
import { deleteAttempt, getAttempt, listAttempts, saveAttempt } from '../src/storage/db';
import { makeBank, testExam } from './helpers';

describe('storage', () => {
  it('restores a saved test exactly, so a refresh loses nothing', async () => {
    let s = createSession(buildPaper(testExam, makeBank(3)), 'r1', 1);
    s = sessionReducer(s, { type: 'select', option: 2 });
    s = sessionReducer(s, { type: 'save-next' });
    s = sessionReducer(s, { type: 'tick', ms: 42_000, now: 2 });
    await saveAttempt(s);
    const restored = await getAttempt('r1');
    expect({ ...restored, updatedAt: 0 }).toEqual({ ...s, updatedAt: 0 });
  });

  it('lists attempts newest first and deletes them', async () => {
    const paper = buildPaper(testExam, makeBank(1));
    await saveAttempt(createSession(paper, 'old', 10));
    await saveAttempt(createSession(paper, 'new', 20));
    const ids = (await listAttempts('test-exam')).map((a) => a.id);
    expect(ids.indexOf('new')).toBeLessThan(ids.indexOf('old'));
    await deleteAttempt('old');
    expect(await getAttempt('old')).toBeUndefined();
  });
});
