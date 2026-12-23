import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { exam } from '../src/config/exams';
import { sampleResult } from '../src/config/sample';
import { AddScreen } from '../src/screens/AddScreen';
import { HomeScreen } from '../src/screens/HomeScreen';
import { ReportScreen } from '../src/screens/ReportScreen';
import { deleteResult, getTarget, listResults, saveResult, saveTarget } from '../src/storage/db';

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/add" element={<AddScreen />} />
        <Route path="/edit/:id" element={<AddScreen />} />
        <Route path="/report/:id" element={<ReportScreen />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(async () => {
  localStorage.clear();
  for (const r of await listResults(exam.id)) await deleteResult(r.id);
  await saveTarget(exam.id, null);
});
afterEach(cleanup);

describe('adding a result', () => {
  it('goes from typed totals to a saved report', async () => {
    const user = userEvent.setup();
    open('/add');
    await user.click(screen.getByRole('radio', { name: 'Totals only' }));
    await user.type(screen.getByLabelText('Right'), '55');
    await user.type(screen.getByLabelText('Wrong'), '0');
    await user.type(screen.getByLabelText('Minutes used'), '41');
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(await screen.findByRole('heading', { name: 'Accurate, but leaving marks behind' })).toBeInTheDocument();
    expect(screen.getByText('Score: 110 out of 200')).toBeInTheDocument();
    expect((await listResults(exam.id))[0].sections[0]).toMatchObject({ right: 55, wrong: 0, minutes: 41 });
  });

  it('explains what is missing instead of saving', async () => {
    const user = userEvent.setup();
    open('/add');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Fill in at least one section');
    expect(await listResults(exam.id)).toEqual([]);
  });

  it('keeps unsaved typing after a refresh', async () => {
    const user = userEvent.setup();
    open('/add');
    await user.type(screen.getAllByLabelText('Right')[0], '18');
    cleanup();
    open('/add');
    expect(screen.getAllByLabelText('Right')[0]).toHaveValue('18');
    await user.click(screen.getByRole('button', { name: 'Start fresh' }));
    expect(screen.getAllByLabelText('Right')[0]).toHaveValue('');
  });

  it('edits in place, keeping one result', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 'e1' });
    open('/edit/e1');
    const name = await screen.findByLabelText('Name (optional)');
    await user.clear(name);
    await user.type(name, 'Renamed');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('heading', { name: /Renamed/ })).toBeInTheDocument();
    const all = await listResults(exam.id);
    expect(all).toHaveLength(1);
    expect(all[0].sections).toEqual(sampleResult.sections);
  });
});

describe('the report', () => {
  it('shows the sample without saving anything', async () => {
    open('/report/sample');
    expect(await screen.findByText('This is a sample with made-up numbers.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(await listResults(exam.id)).toEqual([]);
  });

  it('asks for topics when there are none, and does not invent weak ones', async () => {
    await saveResult({ ...sampleResult, id: 'n1', sections: sampleResult.sections.map((s) => ({ ...s, topics: [] })) });
    open('/report/n1');
    expect(await screen.findByRole('link', { name: 'Add topics' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Topic map' })).toBeNull();
  });

  it('remembers the target and shows a way to reach it', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 't1' });
    open('/report/t1');
    await user.type(await screen.findByLabelText('Target score out of 200'), '140');
    expect(screen.getByText('One way to get there')).toBeInTheDocument();
    expect(await getTarget(exam.id)).toBe(140);
  });

  it('deletes after asking', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 'd1' });
    open('/report/d1');
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(within(document.querySelector('dialog')!).getByText('Delete'));
    expect(await screen.findByText('Your first report')).toBeInTheDocument();
    expect(await listResults(exam.id)).toEqual([]);
  });
});
