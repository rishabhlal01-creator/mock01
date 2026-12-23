import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Palette } from '../src/components/test/Palette';
import { buildPaper } from '../src/engine/paper';
import { createSession, sessionReducer } from '../src/engine/session';
import { makeBank, testExam } from './helpers';

describe('Palette', () => {
  it('describes each question state in words, not only colour', async () => {
    let s = createSession(buildPaper(testExam, makeBank(5)), 'p', 0);
    s = sessionReducer(s, { type: 'select', option: 0 });
    s = sessionReducer(s, { type: 'save-next' });
    s = sessionReducer(s, { type: 'mark-next' });
    const onGo = vi.fn();
    render(<Palette session={s} onGo={onGo} />);

    expect(screen.getByRole('button', { name: 'Question 1, answered' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Question 2, marked for review' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Question 3, not answered, current' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Question 4, not visited' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Question 4, not visited' }));
    expect(onGo).toHaveBeenCalledWith(3);
  });
});
