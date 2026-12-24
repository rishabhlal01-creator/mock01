import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ibpsCsaMains as ibps } from '../src/config/exams/ibps-csa-mains';
import { sscCglTier1 as ssc } from '../src/config/exams/ssc-cgl-tier1';
import { dateIn } from '../src/engine/dates';
import { compare, insights } from '../src/engine/progress';
import type { Result } from '../src/engine/types';
import { chooseExam } from '../src/hooks/useExam';
import { mocksTemplate, readMocks, toCsv } from '../src/importers/sheet';
import { ManyScreen } from '../src/screens/ManyScreen';
import { ProgressScreen } from '../src/screens/ProgressScreen';
import { deleteResult, listResults } from '../src/storage/db';

/** An SSC mock with the same right and wrong in each section, except where given. */
const mock = (n: number, right: number, wrong: number, over: Record<string, [number, number]> = {}, topics: Record<string, string> = {}): Result => ({
  id: `m${n}`, examId: ssc.id, kind: 'mock', platform: '', name: `Mock ${n}`, date: `2026-01-${String(n).padStart(2, '0')}`, createdAt: n, rank: null, takers: null, percentile: null, guesses: null,
  sections: ssc.sections.map((s) => {
    const [r, w] = over[s.id] ?? [right, wrong];
    return { sectionId: s.id, total: 25, right: r, wrong: w, minutes: null, topics: topics[s.id] ? [{ topicId: topics[s.id], right: 0, wrong: Math.min(1, w), skipped: 0 }] : [] };
  }),
});
const titles = (list: Result[]) => insights(list, ssc).map((x) => x.title);

describe('dates people write', () => {
  it.each([
    ['Test Date: Oct 25, 2026', '2026-10-25'],
    ['25th October 2026, 5:23 pm', '2026-10-25'],
    ['25/10/2026', '2026-10-25'],
    ['17:23 25-10-2026', '2026-10-25'],
    ['2026-10-25', '2026-10-25'],
    ['31/02/2026 then 1 Mar 2026', '2026-03-01'],
  ])('%s', (text, date) => expect(dateIn(text)).toBe(date));
  it('finds none where there is none', () => expect(dateIn('NICL AO 2026 Mock 1, 55/100')).toBeUndefined());
});

describe('comparing mocks', () => {
  it('lines up score, accuracy, attempts and sections, newest first, with averages', () => {
    const c = compare([mock(1, 10, 5), mock(2, 20, 5)], ssc);
    expect(c.columns).toEqual(['Score', 'Accuracy', 'Attempted', 'Reasoning', 'Awareness', 'Quant', 'English']);
    expect(c.rows.map((r) => r.result.id)).toEqual(['m2', 'm1']);
    // 20 × 2 − 5 × 0.5 = 37.5 of 50; 10 × 2 − 2.5 = 17.5 of 50
    expect(c.rows[0].values.slice(0, 3)).toEqual([0.75, 0.8, 1]);
    expect(c.average[0]).toBeCloseTo(0.55);
  });
  it('leaves gaps where a test does not tell', () => {
    const card: Result = { ...mock(3, 0, 0), kind: 'real', sections: [{ sectionId: 'english', basis: 'marks', total: 25, right: 0, wrong: 0, marks: 30, minutes: null, topics: [] }] };
    const c = compare([mock(1, 10, 5), card], ssc);
    expect(c.rows[0].values).toEqual([0.6, null, null, null, null, null, 0.6]);
    expect(c.average[1]).toBeCloseTo(2 / 3);
  });
});

describe('what mocks say together', () => {
  it('says nothing from one mock', () => expect(insights([mock(1, 10, 5)], ssc)).toEqual([]));
  it('tells a rise, a fall and no real change apart', () => {
    expect(titles([mock(1, 10, 5), mock(2, 15, 5)])[0]).toBe('Your score is going up');
    expect(titles([mock(1, 15, 5), mock(2, 10, 5)])[0]).toBe('Your score is going down');
    expect(titles([mock(1, 15, 5), mock(2, 15, 6)])[0]).toBe('Your score is holding steady');
  });
  it('compares the newer half with the older half once there are four', () => {
    expect(insights([mock(1, 10, 0), mock(2, 10, 0), mock(3, 15, 0), mock(4, 20, 0)], ssc)[0].detail).toBe('Your latest 2 tests averaged 70%, against 40% in the 2 tests before.');
  });
  it('names the weakest section and the biggest change', () => {
    const list = [mock(1, 15, 0, { 'quantitative-aptitude': [5, 0], english: [10, 0] }), mock(2, 15, 0, { 'quantitative-aptitude': [6, 0], english: [20, 0] })];
    expect(titles(list)).toEqual(expect.arrayContaining(['Quant holds you back', 'English changed the most']));
  });
  it('links attempts to score only with four mocks and a clear gap', () => {
    const rush = [mock(1, 14, 2), mock(2, 14, 1), mock(3, 11, 14), mock(4, 11, 13)];
    expect(titles(rush)).toContain('You score more when you attempt fewer');
    expect(titles(rush.slice(0, 3)).join()).not.toContain('attempt');
    expect(titles([1, 2, 3, 4].map((n) => mock(n, 14, 2))).join()).not.toContain('attempt');
  });
  it('points out topics missed again and again, not once', () => {
    const topic = { 'quantitative-aptitude': 'geometry' };
    expect(insights([mock(1, 10, 5, {}, topic), mock(2, 10, 5, {}, topic), mock(3, 10, 5)], ssc).at(-1)!.detail).toContain('Geometry (2 of 2 tests)');
    expect(titles([mock(1, 10, 5, {}, topic), mock(2, 10, 5)])).not.toContain('The same topics keep costing you');
  });
});

describe('a spreadsheet with a row for each mock', () => {
  it('asks for marks only where they are needed, and reads its own template', () => {
    expect(mocksTemplate(ssc)[0]).not.toContain('Reasoning marks');
    const [head] = mocksTemplate(ibps);
    const row = head.map((h) => ({ Name: 'Mock 7', Platform: 'Site', Date: '18/12/2026', 'Reasoning right': '21', 'Reasoning wrong': '3', 'Reasoning marks': '30', 'Reasoning minutes': '35' })[h] ?? '');
    expect(readMocks(toCsv([head, row]), ibps)).toEqual({ ok: true, list: [{ name: 'Mock 7', platform: 'Site', date: '2026-12-18', data: { sections: { reasoning: { total: 40, right: 21, wrong: 3, marks: 30, minutes: 35 } }, notes: [] } }] });
  });
  it('says what is wrong with others', () => {
    expect(readMocks('Name,Date\nA,1', ssc)).toMatchObject({ ok: false, error: expect.stringContaining('Reasoning right') });
    expect(readMocks('Name,Reasoning right,Reasoning wrong\nA,ten,2', ssc)).toMatchObject({ ok: false, error: expect.stringContaining('Row 2') });
    expect(readMocks('PK\u0003', ssc)).toMatchObject({ ok: false, error: expect.stringContaining('CSV') });
  });
});

describe('the several-mocks screen', () => {
  const open = () =>
    render(
      <MemoryRouter initialEntries={['/add-many']}>
        <Routes>
          <Route path="/add-many" element={<ManyScreen />} />
          <Route path="/progress" element={<ProgressScreen />} />
        </Routes>
      </MemoryRouter>,
    );
  beforeEach(async () => {
    localStorage.clear();
    chooseExam(ssc.id);
    for (const r of await listResults()) await deleteResult(r.id);
  });
  afterEach(cleanup);

  it('saves the filled ones, skips blank ones, and compares them', async () => {
    const user = userEvent.setup();
    open();
    for (const [i, right] of ['10', '18'].entries()) {
      await user.type(screen.getAllByLabelText('English: right')[i], right);
      await user.type(screen.getAllByLabelText('English: wrong')[i], '2');
    }
    await user.click(screen.getByRole('button', { name: 'Add another mock' }));
    expect(screen.getByText('2 mocks filled in')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save and compare' }));
    const table = within(await screen.findByRole('region', { name: /side by side/ }));
    expect(table.getAllByRole('row')).toHaveLength(4); // heading, two mocks, average
    expect(screen.getByRole('heading', { name: 'What your mocks say together' })).toBeInTheDocument();
    expect((await listResults(ssc.id)).map((r) => r.name).sort()).toEqual(['Mock 1', 'Mock 2']);
  });
  it('marks a problem instead of saving part of the list', async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole('button', { name: 'Save and compare' }));
    expect(screen.getByText('Fill in at least one mock')).toBeInTheDocument();
    await user.type(screen.getAllByLabelText('English: right')[0], '10');
    await user.type(screen.getAllByLabelText('English: wrong')[0], '2');
    await user.type(screen.getAllByLabelText('Quant: right')[1], '20');
    await user.type(screen.getAllByLabelText('Quant: wrong')[1], '9');
    await user.click(screen.getByRole('button', { name: 'Save and compare' }));
    expect(screen.getByRole('alert')).toHaveTextContent("Quant wrong: That's 29 attempted out of 25");
    expect(await listResults()).toEqual([]);
  });
  it('keeps everything typed after a refresh', async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getAllByLabelText('English: right')[1], '17');
    cleanup();
    open();
    expect(screen.getAllByLabelText('English: right')[1]).toHaveValue('17');
  });
  it('fills a card from each row of a spreadsheet', async () => {
    const user = userEvent.setup();
    open();
    const csv = 'Name,Date,Quant right,Quant wrong\nA,1 Jan 2026,10,2\nB,5 Jan 2026,12,3\nC,,14,1';
    await user.upload(screen.getByLabelText('Spreadsheet with a row for each mock'), new File([csv], 'mocks.csv', { type: 'text/csv' }));
    expect(await screen.findByText('3 mocks filled in')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'B' })).toBeInTheDocument();
    expect(screen.getByText('No date was found, so it is set to today.')).toBeInTheDocument();
  });
});
