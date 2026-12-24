import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ibpsCsaMains as ibps } from '../src/config/exams/ibps-csa-mains';
import { sscCglTier1 as exam } from '../src/config/exams/ssc-cgl-tier1';
import { samples } from '../src/config/sample';
import { chooseExam } from '../src/hooks/useExam';
import { AddScreen } from '../src/screens/AddScreen';
import { HomeScreen } from '../src/screens/HomeScreen';
import { PlanScreen } from '../src/screens/PlanScreen';
import { ProgressScreen } from '../src/screens/ProgressScreen';
import { ReportScreen } from '../src/screens/ReportScreen';
import { makeBackup } from '../src/engine/backup';
import { deleteResult, getTargets, listResults, savePlan, saveResult, saveTarget } from '../src/storage/db';

const sampleResult = samples[exam.id];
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
  chooseExam(exam.id);
  for (const r of await listResults()) await deleteResult(r.id);
  for (const key of Object.keys(await getTargets())) await saveTarget(key, null);
  for (const e of [exam, ibps]) await savePlan(e.id, null);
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

  it('names topics to work on before unnamed mistakes, in IBPS only', async () => {
    const at = async (examId: string, topicId: string) => {
      chooseExam(examId);
      const english = samples[examId].sections.find((x) => x.sectionId === 'english')!;
      await saveResult({ ...samples[examId], id: examId, sections: [{ ...english, right: 5, wrong: 15, topics: [{ topicId, right: 0, wrong: 2, skipped: 0 }] }] });
      open(`/report/${examId}`);
      const list = (await screen.findByRole('heading', { name: 'Work on these first' })).parentElement!;
      const names = within(list).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
      cleanup();
      return names;
    };
    expect(await at(exam.id, 'idioms')).toEqual(['English, topic not given', 'Idioms and phrases']);
    expect(await at(ibps.id, 'cloze')).toEqual(['Cloze test', 'English, topic not given']);
  });

  it('remembers the target and shows a way to reach it', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 't1' });
    open('/report/t1');
    await user.type(await screen.findByLabelText('Target score out of 200'), '140');
    expect(screen.getByText('One way to get there')).toBeInTheDocument();
    expect((await getTargets())[exam.id]).toBe(140);
  });

  it('deletes after asking', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 'd1' });
    open('/report/d1');
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Your first report')).toBeInTheDocument();
    expect(await listResults(exam.id)).toEqual([]);
  });
});

describe('step 2 screens', () => {
  const routes = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/add" element={<AddScreen />} />
          <Route path="/report/:id" element={<ReportScreen />} />
          <Route path="/plan" element={<PlanScreen />} />
          <Route path="/progress" element={<ProgressScreen />} />
        </Routes>
      </MemoryRouter>,
    );

  it('fills the form from pasted result text, then saves after checking', async () => {
    const user = userEvent.setup();
    routes('/add');
    await user.click(screen.getByRole('button', { name: 'Paste result page' }));
    await user.click(screen.getByLabelText('Result page text'));
    await user.paste('Correct 55/100 Incorrect 0/100 Skipped 44/100 Unseen 1/100');
    await user.click(screen.getByRole('button', { name: 'Read the numbers' }));
    expect(screen.getByText(/Filled from your result page/)).toBeInTheDocument();
    expect(screen.getByLabelText('Right')).toHaveValue('55');
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(await screen.findByRole('heading', { name: 'Accurate, but leaving marks behind' })).toBeInTheDocument();
  });

  it('marks answers and tags a mistake with its topic', async () => {
    const user = userEvent.setup();
    routes('/add');
    await user.click(screen.getByRole('button', { name: 'Mark my answers' }));
    await user.selectOptions(screen.getByLabelText('Which questions?'), 'english');
    await user.click(screen.getByLabelText('Your answers'));
    await user.paste(`B-${'A'.repeat(23)}`);
    await user.click(screen.getByLabelText('Answer key'));
    await user.paste('A'.repeat(25));
    await user.click(screen.getByRole('button', { name: 'Mark them' }));
    expect(screen.getByText('23 right · 1 wrong · 1 skipped')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Topic of question 1'), 'idioms');
    await user.click(screen.getByRole('button', { name: 'Fill the form' }));
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(await screen.findByRole('heading', { name: 'Work on these first' })).toBeInTheDocument();
    const [r] = await listResults(exam.id);
    expect(r.sections).toEqual([{ sectionId: 'english', total: 25, right: 23, wrong: 1, minutes: null, topics: [{ topicId: 'idioms', right: 0, wrong: 1, skipped: 0 }] }]);
  });

  it('makes a plan, keeps ticks, and asks for sections when only totals exist', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 'p1', sections: [{ sectionId: 'overall', total: 100, right: 50, wrong: 10, minutes: null, topics: [] }] });
    routes('/plan');
    expect(await screen.findByText('Add section numbers first')).toBeInTheDocument();
    cleanup();
    await saveResult({ ...sampleResult, id: 'p2' });
    routes('/plan');
    await user.click(await screen.findByRole('button', { name: 'Make my plan' }));
    const box = (await screen.findAllByRole('checkbox'))[0];
    await user.click(box);
    expect(box).toBeChecked();
    expect(screen.getByText(/of \d+ steps done/).textContent).toMatch(/^1 of/);
    cleanup();
    routes('/plan');
    expect((await screen.findAllByRole('checkbox'))[0]).toBeChecked();
  });

  it('restores a backup into an empty browser', async () => {
    const user = userEvent.setup();
    routes('/progress');
    expect(await screen.findByText('Nothing to compare yet')).toBeInTheDocument();
    const file = new File([makeBackup({ results: [{ ...sampleResult, id: 'b1' }], targets: { [exam.id]: 140 }, plans: [] }, new Date(0))], 'backup.json', { type: 'application/json' });
    await user.upload(document.querySelector('input[type=file]') as HTMLInputElement, file);
    expect(await screen.findByText('Restored 1 result.')).toBeInTheDocument();
    expect(await listResults(exam.id)).toHaveLength(1);
    expect((await getTargets())[exam.id]).toBe(140);
  });
});

describe('choosing IBPS CSA Mains', () => {
  const all = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/add" element={<AddScreen />} />
          <Route path="/edit/:id" element={<AddScreen />} />
          <Route path="/report/:id" element={<ReportScreen />} />
          <Route path="/plan" element={<PlanScreen />} />
          <Route path="/progress" element={<ProgressScreen />} />
        </Routes>
      </MemoryRouter>,
    );
  const ibpsSample = samples[ibps.id];

  it('switches the whole app, keeps each exam’s results apart, and remembers the choice', async () => {
    const user = userEvent.setup();
    await saveResult({ ...sampleResult, id: 's1', name: 'My SSC mock' });
    await saveResult({ ...ibpsSample, id: 'i1', name: 'My bank mock' });
    all('/');
    expect(await screen.findByRole('heading', { name: 'My SSC mock' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'IBPS CSA Mains' }));
    expect(screen.getByRole('heading', { name: 'My bank mock' })).toBeInTheDocument();
    expect(screen.queryByText('My SSC mock')).toBeNull();
    expect(screen.getByRole('link', { name: 'About this exam' })).toBeInTheDocument();
    expect(localStorage.getItem('exam')).toBe(ibps.id);
  });

  it('gives an estimate from right and wrong, and the exact score once marks are added', async () => {
    const user = userEvent.setup();
    chooseExam(ibps.id);
    all('/add');
    expect(screen.getByRole('radio', { name: 'Only marks' })).toBeInTheDocument();
    const reasoning = within(screen.getByRole('group', { name: 'Reasoning Ability' }));
    await user.type(reasoning.getByLabelText('Right'), '20');
    await user.type(reasoning.getByLabelText('Wrong'), '4');
    expect(screen.getByText('about 29')).toBeInTheDocument();
    await user.type(reasoning.getByLabelText('Marks'), '60');
    expect(screen.getByText('20 right and 4 wrong give 18 to 39 marks')).toBeInTheDocument();
    await user.clear(reasoning.getByLabelText('Marks'));
    await user.type(reasoning.getByLabelText('Marks'), '27.75');
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(await screen.findByText('Score: 27.75 out of 60')).toBeInTheDocument();
    expect(screen.queryByText('This score is an estimate')).toBeNull();
    expect((await listResults(ibps.id))[0]).toMatchObject({ pattern: '2026', sections: [{ sectionId: 'reasoning', marks: 27.75 }] });
  });

  it('follows an older paper when its year is chosen', async () => {
    const user = userEvent.setup();
    chooseExam(ibps.id);
    all('/add');
    const quant = within(screen.getByRole('group', { name: 'Quantitative Aptitude' }));
    expect(quant.getByLabelText('Questions')).toHaveValue('40');
    await user.selectOptions(screen.getByLabelText('Paper pattern'), '2025');
    expect(quant.getByLabelText('Questions')).toHaveValue('35');
    expect(quant.getByLabelText('Minutes used')).toHaveAttribute('placeholder', 'of 30');
  });

  it('sets the target from an official cut-off, and warns about a section below its minimum', async () => {
    const user = userEvent.setup();
    chooseExam(ibps.id);
    await saveResult({ ...ibpsSample, id: 'i2' });
    all('/report/i2');
    await user.selectOptions(await screen.findByLabelText('State you applied for'), 'Uttar Pradesh');
    await user.selectOptions(screen.getByLabelText('Category'), 'General (UR)');
    await user.click(screen.getByRole('button', { name: 'Use as my target' }));
    expect(screen.getByLabelText('Target score out of 200')).toHaveValue('84.5');
    await user.type(screen.getByLabelText('Quant, out of 50'), '20');
    expect(screen.getByText(/Below your minimum in Quantitative Aptitude \(by 1.5\)/)).toBeInTheDocument();
    expect(await getTargets()).toEqual({ [ibps.id]: 84.5, [`${ibps.id}/quantitative-aptitude`]: 20 });
  });

  it('opens a report of the other exam from a link, and moves the app there', async () => {
    await saveResult({ ...ibpsSample, id: 'i3', name: 'Linked' });
    all('/report/i3');
    expect(await screen.findByRole('heading', { name: /Linked/ })).toBeInTheDocument();
    expect(localStorage.getItem('exam')).toBe(ibps.id);
  });

  it('keeps a half-filled form for each exam', async () => {
    const user = userEvent.setup();
    all('/add');
    await user.type(screen.getAllByLabelText('Right')[0], '18');
    await user.click(screen.getByRole('radio', { name: 'IBPS CSA Mains' }));
    expect(screen.getAllByLabelText('Right')[0]).toHaveValue('');
    await user.type(screen.getAllByLabelText('Right')[0], '9');
    await user.click(screen.getByRole('radio', { name: 'SSC CGL Tier 1' }));
    expect(screen.getAllByLabelText('Right')[0]).toHaveValue('18');
  });

  it('restores a backup with both exams', async () => {
    const user = userEvent.setup();
    all('/progress');
    await screen.findByText('Nothing to compare yet');
    const file = new File([makeBackup({ results: [{ ...sampleResult, id: 'b1' }, { ...ibpsSample, id: 'b2' }], targets: { [ibps.id]: 90 }, plans: [] }, new Date(0))], 'b.json', { type: 'application/json' });
    await user.upload(document.querySelector('input[type=file]') as HTMLInputElement, file);
    expect(await screen.findByText('Restored 2 results in SSC CGL Tier 1 and IBPS CSA Mains.')).toBeInTheDocument();
    expect(await listResults(ibps.id)).toHaveLength(1);
    expect(await getTargets()).toEqual({ [ibps.id]: 90 });
  });

  it('reports on a scorecard with only marks, without made-up accuracy', async () => {
    const user = userEvent.setup();
    chooseExam(ibps.id);
    all('/add');
    await user.click(screen.getByRole('radio', { name: 'Real exam' }));
    await user.click(screen.getByRole('radio', { name: 'Only marks' }));
    for (const [i, v] of ['16.25', '23.5', '27.75', '18.5'].entries()) await user.type(screen.getAllByLabelText('Marks')[i], v);
    await user.click(screen.getByRole('button', { name: 'See my report' }));
    expect(await screen.findByRole('heading', { name: 'Your marks, and nothing else' })).toBeInTheDocument();
    for (const gone of ['Accuracy', 'Attempted']) expect(screen.queryByText(gone)).toBeNull();
    for (const gone of ['Where your marks went', 'What to attempt first', 'Was guessing worth it?']) expect(screen.queryByRole('heading', { name: gone })).toBeNull();
    await user.selectOptions(screen.getByLabelText('State you applied for'), 'Uttar Pradesh');
    await user.selectOptions(screen.getByLabelText('Category'), 'General (UR)');
    expect(screen.getByText(/You are 0.75 above it/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('State you applied for'), 'Ladakh');
    await user.selectOptions(screen.getByLabelText('Category'), 'SC');
    expect(screen.getByText(/Not available/)).toBeInTheDocument();
  });

  it('never compares raw mock marks with a normalised cut-off as equals', async () => {
    const user = userEvent.setup();
    chooseExam(ibps.id);
    await saveResult({ ...ibpsSample, id: 'raw' });
    all('/report/raw');
    await user.selectOptions(await screen.findByLabelText('State you applied for'), 'Uttar Pradesh');
    await user.selectOptions(screen.getByLabelText('Category'), 'General (UR)');
    expect(screen.getByText(/Very roughly, you are 0.75 above it/)).toBeInTheDocument();
    expect(screen.getByText(/different scales/)).toBeInTheDocument();
  });
});
