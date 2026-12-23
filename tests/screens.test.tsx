import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildPaper } from '../src/engine/paper';
import { createSession, sessionReducer, type SessionAction } from '../src/engine/session';
import type { Session } from '../src/engine/types';
import { useTestSession } from '../src/hooks/useTestSession';
import { ReviewScreen } from '../src/screens/ReviewScreen';
import { getAttempt, saveAttempt } from '../src/storage/db';
import { MIN, makeBank, testExam } from './helpers';

const run = (s: Session, ...a: SessionAction[]) => a.reduce(sessionReducer, s);
const fresh = (id: string) => createSession(buildPaper(testExam, makeBank(3)), id, 0);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function openSession(s: Session) {
  await saveAttempt(s);
  let clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  const hook = renderHook(() => useTestSession(s.id));
  await waitFor(() => expect(hook.result.current.state.status).toBe('ready'));
  const session = () => {
    const st = hook.result.current.state;
    if (st.status !== 'ready') throw new Error('not ready');
    return st.session;
  };
  return { ...hook, session, advance: (ms: number) => (clock += ms) };
}

describe('useTestSession', () => {
  it('gives time to the question that was on screen, to the millisecond', async () => {
    const h = await openSession(fresh('time'));
    h.advance(400);
    act(() => h.result.current.dispatch({ type: 'save-next' }));
    h.advance(250);
    act(() => h.result.current.dispatch({ type: 'save-next' }));
    expect(h.session().responses['a-1'].timeMs).toBe(400);
    expect(h.session().responses['a-2'].timeMs).toBe(250);
    expect(h.session().sections[0].remainingMs).toBe(15 * MIN - 650);
  });

  it('does not apply a click to the next section when time has just run out', async () => {
    const h = await openSession(run(fresh('stale'), { type: 'tick', ms: 15 * MIN - 100, now: 0 }));
    h.advance(200);
    act(() => h.result.current.dispatch({ type: 'finish-section', now: 1 }));
    expect(h.session().sectionIndex).toBe(1); // not 2
  });

  it('saves changes so that reopening restores them', async () => {
    const h = await openSession(fresh('persist'));
    act(() => h.result.current.dispatch({ type: 'select', option: 2 }));
    act(() => h.result.current.dispatch({ type: 'save-next' }));
    await waitFor(async () => expect((await getAttempt('persist'))?.responses['a-1'].selected).toBe(2));
    h.unmount();
  });
});

describe('ReviewScreen', () => {
  it('shows both answers and the explanation, and filters by outcome', async () => {
    let s = fresh('review');
    s = run(s, { type: 'select', option: 0 }, { type: 'save-next' }, { type: 'select', option: 1 }, { type: 'mark-next' });
    s = run(s, ...Array(3).fill({ type: 'finish-section', now: 1 }));
    await saveAttempt(s);
    render(
      <MemoryRouter initialEntries={['/review/review']}>
        <Routes>
          <Route path="/review/:attemptId" element={<ReviewScreen />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findAllByText('Correct answer')).toHaveLength(9);

    await userEvent.click(screen.getByRole('radio', { name: /^Wrong/ }));
    expect(screen.getAllByText('Correct answer')).toHaveLength(1);
    expect(screen.getByText('Your answer')).toBeInTheDocument();
    expect(screen.getByText('Because.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Report wrong question/ })).toHaveAttribute('href', expect.stringContaining('a-2'));

    await userEvent.click(screen.getByRole('radio', { name: /^Marked/ }));
    expect(screen.getAllByText('Correct answer')).toHaveLength(1);

    await userEvent.click(screen.getByRole('radio', { name: 'Section B' }));
    expect(screen.getByText('Nothing matches this filter')).toBeInTheDocument();
  });
});
