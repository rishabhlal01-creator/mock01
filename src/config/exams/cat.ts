import type { About, ExamConfig } from '../../engine/types';

/**
 * The official CAT bulletin could not be read (the exam's server refuses
 * automated visits), so the pattern rests on five analyses of the paper that
 * agree. Yearly update: check the bulletin on iimcat.ac.in, move old numbers
 * into `older`, then update the calls table from each IIM's admission policy.
 *
 * `groups` splits each section into multiple-choice and typed questions. Sites
 * differ on the split; it only decides how low or high a score could be.
 */

const RIGHT = 3;
const split = (choice: number, typed: number) => ({
  questionCount: choice + typed,
  // On average: a wrong answer costs 1 only when the question was multiple choice.
  marking: { correct: RIGHT, wrong: -choice / (choice + typed), penaltyVaries: true as const },
  groups: [{ count: choice, marks: RIGHT, penalty: 1 }, { count: typed, marks: RIGHT, penalty: 0 }],
});

const about: About = {
  paper: 'Not official: we could not read the CAT 2026 bulletin. Five sites that analysed the paper all give these numbers.',
  topics: 'the three slots of 2026, out of 24, 22 and 22 questions',
  checked: '2026-12-25',
  sources: {
    iima: { name: 'IIM Ahmedabad, admission policy 2027–29', url: 'https://www.iima.ac.in/sites/default/files/2026-09/AdmissionProcedure_PGP_1109_2026.pdf' },
    iimc: { name: 'IIM Calcutta, admission procedure', url: 'https://www.iimcal.ac.in/programs/pgp/admission/admission-policy/admission-procedure-for-domestic-candidates' },
    iimi: { name: 'IIM Indore, admission procedure 2027–29', url: 'https://iimidr.ac.in/wp-content/uploads/2026/11/Admissions-Procedure-PGP-2027-29-Batch.pdf' },
    iimk: { name: 'IIM Kozhikode, admission policy 2027–29', url: 'https://iimk.ac.in/uploads/programsmenu/PGP%20Admissions%20Policy%2027-29%20(1)_20261208042925.pdf' },
    iiml: { name: 'IIM Lucknow, admission policy 2027–29', url: 'https://www.iiml.ac.in/sites/default/files/2026-12/IIML%20Admission%20Policy%20Batch%202027-2029.pdf' },
    cracku: { name: 'Cracku, CAT 2026', url: 'https://cracku.in/cat-exam-analysis-2026/' },
    mbau: { name: 'MBAUniverse, CAT 2026', url: 'https://www.mbauniverse.com/cat/analysis' },
    testbook: { name: 'Testbook, CAT 2026', url: 'https://testbook.com/news/cat-exam-analysis-2026/' },
    toprankers: { name: 'Toprankers, CAT 2026', url: 'https://www.toprankers.com/cat-exam-analysis' },
    edushastra: { name: 'Edushastra, CAT 2026', url: 'https://www.edushastra.com/cat-2026-exam-analysis/' },
    organiser: { name: 'Organiser, CAT 2026 result', url: 'https://organiser.org/2026/12/24/434300/bharat/cat-2026-result-declared-12-candidates-scored-100-percentile-iims-to-release-mba-admission-shortlists-next/' },
  },
  facts: [
    { label: 'Section names and order', text: 'Verbal Ability and Reading Comprehension, then Data Interpretation and Logical Reasoning, then Quantitative Ability.', source: 'iimc' },
    { label: 'Minimums at IIM Ahmedabad', text: 'Percentiles in CAT 2026 for the total and for each section, by category.', source: 'iima' },
    { label: 'Minimums at IIM Calcutta', text: 'By category. You also need a raw score of zero or more in every section, and the actual cut-offs may be much higher.', source: 'iimc' },
    { label: 'Minimums at IIM Indore', text: 'By category, for the total and each section.', source: 'iimi' },
    { label: 'Minimums at IIM Kozhikode', text: 'By category. You also need a scaled score above zero in every section.', source: 'iimk' },
    { label: 'Minimums at IIM Lucknow', text: 'By category. The app shows the MBA programme; Agribusiness and Sustainable Management ask for less.', source: 'iiml' },
  ],
  estimates: [
    { label: 'Questions, marks and time', text: '68 questions, 204 marks, 120 minutes. +3 for a right answer, −1 for a wrong multiple-choice answer, nothing off for a wrong typed answer. You can’t move between sections.', sources: ['cracku', 'mbau', 'testbook', 'toprankers', 'edushastra'] },
    { label: 'Typed questions', text: 'Sites say 22 to 25 in all. The app assumes 6, 11 and 8, the widest split given, to show how low or high a score could be.', sources: ['cracku', 'mbau', 'toprankers'] },
    { label: 'Marks for a percentile', text: 'For CAT 2026, from these sites. The middle of their figures is used, and the lowest and highest are shown.', sources: ['cracku', 'mbau', 'testbook', 'toprankers', 'edushastra'] },
    { label: 'How often each topic is asked', text: 'The range across the three slots of 2026. Sets in Data Interpretation and Logical Reasoning are grouped by us.', sources: ['mbau', 'testbook', 'toprankers', 'edushastra'] },
    { label: 'Good attempts', text: 'The lowest and highest figure these sites gave, across all slots.', sources: ['cracku', 'mbau', 'testbook', 'toprankers', 'edushastra'] },
    { label: 'Result of CAT 2026', text: 'Reported to be out since 23 December 2026.', sources: ['organiser'] },
    { label: 'Pattern of 2023', text: '66 questions, with 20 in Data Interpretation and Logical Reasoning.', sources: ['mbau'] },
    { label: 'Study steps, timed targets, order of attempt and mistakes', text: 'Our own advice. Ask someone who has done well in CAT to check it.', sources: [] },
  ],
  unverified: [
    'The pattern itself, from the official bulletin. Its server refuses automated visits.',
    'The exact number of typed questions in each section.',
    'Marks for a percentile. The IIMs don’t publish this, and it changes with every slot and year.',
    'Minimums at IIM Bangalore. Its admission policy could not be opened.',
    'Actual cut-offs for interview calls. They can be well above the minimums and depend on your academics too.',
  ],
};

export const cat: ExamConfig = {
  id: 'cat',
  name: 'CAT',
  pattern: { id: '2026', name: '2024 to 2026: 68 questions' },
  older: [{ id: '2023', name: '2023: 66 questions', changes: { dilr: { ...split(10, 10), durationMinutes: 40 } } }],
  // Good attempts in 2026 were put at 33 to 50 of 68.
  fullAttempt: 0.55,
  guided: true,
  penaltyNote: '1 for each wrong multiple-choice answer',
  scaled: true,
  doubt: { source: 'We don’t know which of your answers were typed', what: 'a wrong typed answer costs nothing and a wrong multiple-choice answer costs 1' },
  guess: { marking: { correct: RIGHT, wrong: -1 }, note: 'That is for multiple choice, where a blind guess among four options breaks even. Typed answers have no penalty, so never leave one blank.' },
  targetNote: 'Pick the percentile you need to see about how many marks it took in 2026.',
  realExamNote: 'Use your scorecard: choose “Only marks” below, and add your scaled scores and percentiles.',
  calls: {
    title: 'IIM minimums',
    note: 'Official minimum percentiles in CAT 2026 for the 2027–29 batch. Clearing them makes you eligible; an interview call often needs more, and depends on your academics too.',
    sections: ['varc', 'dilr', 'qa'],
    categories: ['General', 'EWS', 'NC-OBC', 'SC', 'ST', 'PwD'],
    rows: [
      { name: 'IIM Ahmedabad', url: about.sources.iima.url, needs: { General: [95, 85, 85, 85], EWS: [95, 85, 85, 85], 'NC-OBC': [90, 80, 80, 80], SC: [85, 75, 75, 75], ST: [75, 65, 65, 65], PwD: [85, 75, 75, 75] } },
      { name: 'IIM Calcutta', url: about.sources.iimc.url, needs: { General: [85, 80, 80, 75], EWS: [75, 70, 65, 65], 'NC-OBC': [75, 70, 65, 65], SC: [70, 65, 60, 60], ST: [65, 55, 55, 55], PwD: [55, 45, 45, 45] } },
      { name: 'IIM Indore', url: about.sources.iimi.url, needs: { General: [90, 80, 80, 80], EWS: [90, 80, 80, 80], 'NC-OBC': [80, 70, 70, 70], SC: [60, 55, 55, 55], ST: [45, 40, 40, 40], PwD: [45, 40, 40, 40] } },
      { name: 'IIM Kozhikode', url: about.sources.iimk.url, needs: { General: [85, 75, 75, 75], EWS: [75, 65, 65, 65], 'NC-OBC': [75, 65, 65, 65], SC: [65, 55, 55, 55], ST: [55, 45, 45, 45], PwD: [55, 45, 45, 45] } },
      { name: 'IIM Lucknow', url: about.sources.iiml.url, needs: { General: [90, 85, 85, 85], EWS: [82, 77, 77, 77], 'NC-OBC': [82, 77, 77, 77], SC: [65, 55, 55, 55], ST: [60, 50, 50, 50], PwD: [60, 50, 50, 50] } },
    ],
  },
  percentiles: {
    year: '2026',
    total: [
      { percentile: 80, marks: 40, low: 38, high: 46 },
      { percentile: 85, marks: 44, low: 44, high: 45 },
      { percentile: 90, marks: 52, low: 50, high: 60 },
      { percentile: 95, marks: 64, low: 62, high: 70 },
      { percentile: 99, marks: 86, low: 80, high: 92 },
      { percentile: 99.5, marks: 103, low: 95, high: 105 },
    ],
    sections: {
      varc: [[80, 20], [90, 25], [95, 31], [99, 42]],
      dilr: [[80, 12], [90, 17], [95, 20], [99, 28]],
      qa: [[80, 12], [90, 17], [95, 21], [99, 31]],
    },
  },
  about,
  sections: [
    {
      id: 'varc',
      name: 'Verbal Ability and Reading Comprehension',
      shortName: 'VARC',
      aliases: ['verbal ability reading comprehension', 'verbal', 'va and rc', 'va rc', 'section 1', 'section i'],
      icon: 'language',
      ...split(18, 6),
      durationMinutes: 40,
      goodAttempts: [{ year: '2026', from: 12, to: 20, of: 24 }],
      method: { practise: 'Do 20 past CAT questions of this type and write why each wrong option is wrong.', timed: 'Do 8 questions in 14 minutes. Aim for 6 right.', revise: 'Go over your reasons again after 3 days, then after 10.' },
      topics: [
        { id: 'cat-rc', name: 'Reading comprehension', perPaper: 16, asked: '16 in every slot', learn: 'Four passages of about 500 words on society, science, economics and ideas: main idea, tone, inference and detail', tip: 'Write each paragraph’s job in a few words as you read. The answer is usually there.', practise: 'Do 2 past CAT passages a day, from subjects you avoid.', timed: 'One passage with 4 questions in 9 minutes, 3 right.', revise: 'Read your wrong passages again after a week, options covered.', mistake: 'Choosing an option that is too strong: always, only, never.' },
        { id: 'cat-jumbles', name: 'Para jumbles', perPaper: 3, asked: '2–3, typed', speed: 'quick', learn: 'Order of ideas, pronouns, connectors and time', tip: 'Typed, with no penalty: always enter an order.', practise: 'Do 5 a day from past papers.', timed: '3 questions in 6 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Leaving it blank although a wrong answer costs nothing.' },
        { id: 'cat-cloze', name: 'Cloze paragraph', perPaper: 3, asked: '3–4, new in 2026', speed: 'quick', learn: 'Four numbered blanks and sets of words to fit them', tip: 'Fix the blank with the clearest clue, then test the whole set.', practise: 'Do 20 passages with several blanks.', timed: '3 questions in 5 minutes, 2 right.', revise: 'Test missed words after a day and a week.', mistake: 'Checking one blank and trusting the rest of the set.' },
        { id: 'cat-summary', name: 'Para summary', perPaper: 2, asked: '2–3', learn: 'What a paragraph says as a whole, without extra or missing points', tip: 'Say it in one line first, then find the option closest to it.', practise: 'Do 25, writing your own summary each time.', timed: '3 questions in 5 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Picking an option that covers only the last sentence.' },
        { id: 'cat-odd', name: 'Odd sentence out', perPaper: 0, asked: '0 in most reports, 2 in 2025', speed: 'quick', learn: 'Which sentence belongs to another paragraph', tip: 'Arrange four of them. The one left over is the answer.', practise: 'Do 15 from papers before 2026.', timed: '2 questions in 4 minutes, 1 right.', revise: 'Redo your wrong ones once.', mistake: 'Choosing the sentence with the strangest topic instead of the one that breaks the flow.' },
        { id: 'cat-placement', name: 'Sentence placement', perPaper: 0, asked: 'not reported in 2026', speed: 'quick', learn: 'Where a missing sentence fits', tip: 'Match what the sentence points back to with the line before the gap.', practise: 'Do 15 from papers before 2026.', timed: '2 questions in 3 minutes, 1 right.', revise: 'Redo your wrong ones once.', mistake: 'Testing only the line after the gap.' },
      ],
    },
    {
      id: 'dilr',
      name: 'Data Interpretation and Logical Reasoning',
      shortName: 'DILR',
      aliases: ['data interpretation logical reasoning', 'lrdi', 'di and lr', 'di lr', 'section 2', 'section ii'],
      icon: 'reasoning',
      ...split(11, 11),
      durationMinutes: 40,
      goodAttempts: [{ year: '2026', from: 8, to: 13, of: 22 }],
      method: { practise: 'Solve 2 past CAT sets a day, without a clock at first.', timed: 'Spend 5 minutes choosing among 5 sets, then solve 2 in 25 minutes.', revise: 'Solve your wrong sets again from a blank page after 3 days, then after 10.' },
      topics: [
        { id: 'cat-charts', name: 'Tables and charts', perPaper: 5, asked: '1 set in each slot', learn: 'Tables, bar charts and revenue-and-cost data over several years', tip: 'Check the units and what is missing before you calculate.', practise: 'Solve 10 past sets on tables and charts.', timed: 'One set in 11 minutes, 3 of 4 right.', revise: 'Redo wrong sets after a week.', mistake: 'Working out every cell when a question needs two.' },
        { id: 'cat-missing', name: 'Averages and missing values', perPaper: 5, asked: '1 set in 2 of 3 slots', learn: 'Filling a table from totals, averages and conditions', tip: 'Start with the row or column that has the fewest unknowns.', practise: 'Solve 10 past sets.', timed: 'One set in 12 minutes, 3 of 4 right.', revise: 'Redo wrong sets after a week.', mistake: 'Assuming whole numbers when the set doesn’t say so.' },
        { id: 'cat-arrangement', name: 'Arrangement and scheduling', perPaper: 4, asked: '1 set in 2 of 3 slots', learn: 'People, projects, days and rooms with conditions', tip: 'Draw the grid, then use the clue that fixes most.', practise: 'Solve 12 past sets.', timed: 'One set in 12 minutes, 3 of 4 right.', revise: 'Redo wrong sets after a week.', mistake: 'Not writing down a second possible case.' },
        { id: 'cat-games', name: 'Games and tournaments', perPaper: 4, asked: '1 set in 2 of 3 slots', speed: 'slow', learn: 'Points tables, knockout rounds, moves and winning positions', tip: 'Find what stays the same in every round, such as total points.', practise: 'Solve 8 past sets.', timed: 'One set in 13 minutes, 2 of 4 right.', revise: 'Redo wrong sets after a week.', mistake: 'Trying cases before finding the total that must hold.' },
        { id: 'cat-networks', name: 'Routes and networks', perPaper: 3, asked: '1 set in 2 of 3 slots', speed: 'slow', learn: 'Flow through a diagram, shortest routes and flights', tip: 'What goes into a point must come out: write that for each point.', practise: 'Solve 8 past sets.', timed: 'One set in 13 minutes, 2 of 5 right.', revise: 'Redo wrong sets after a week.', mistake: 'Missing a route that passes through a point twice.' },
        { id: 'cat-venn', name: 'Venn diagrams and groups', perPaper: 1, asked: '0–1 set', learn: 'Three-set diagrams, least and most possible', tip: 'Start from the middle region and work outwards.', practise: 'Solve 6 past sets.', timed: 'One set in 10 minutes, 3 of 4 right.', revise: 'Redo wrong sets once.', mistake: 'Mixing up “only A” and “A”.' },
      ],
    },
    {
      id: 'qa',
      name: 'Quantitative Ability',
      shortName: 'QA',
      aliases: ['quant', 'quantitative aptitude', 'quants', 'maths', 'section 3', 'section iii'],
      icon: 'maths',
      ...split(14, 8),
      durationMinutes: 40,
      goodAttempts: [{ year: '2026', from: 11, to: 18, of: 22 }],
      method: { practise: 'Solve 30 past CAT questions on it, easy ones first.', timed: 'Do 8 questions in 15 minutes. Skip any that takes over 3.', revise: 'Redo your wrong ones after 3 days, then after 10, without looking.' },
      topics: [
        { id: 'cat-percent', name: 'Arithmetic: percentage, profit, interest', perPaper: 3, asked: '6–10 for all arithmetic', speed: 'quick', learn: 'Successive change, profit and loss, simple and compound interest', tip: 'Work from 100 and keep fractions.', practise: 'Do 30 past questions.', timed: '5 questions in 9 minutes, 4 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Taking a percentage of the wrong base.' },
        { id: 'cat-ratio', name: 'Arithmetic: ratio, averages, mixtures', perPaper: 2, asked: '6–10 for all arithmetic', speed: 'quick', learn: 'Ratio, averages, alligation and repeated replacement', tip: 'Use the alligation cross before you write equations.', practise: 'Do 25 past questions.', timed: '4 questions in 8 minutes, 3 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Adding ratios with different bases.' },
        { id: 'cat-work', name: 'Arithmetic: time and work', perPaper: 1, asked: '6–10 for all arithmetic', speed: 'quick', learn: 'Efficiency, people joining and leaving, pipes', tip: 'Take total work as the LCM of the days.', practise: 'Do 20 past questions.', timed: '3 questions in 6 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Adding days instead of work per day.' },
        { id: 'cat-speed', name: 'Arithmetic: speed and distance', perPaper: 2, asked: '6–10 for all arithmetic', learn: 'Relative speed, trains, races, boats and circular tracks', tip: 'Draw the line and mark where they meet.', practise: 'Do 25 past questions.', timed: '4 questions in 9 minutes, 3 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Averaging speeds over equal distances.' },
        { id: 'cat-equations', name: 'Algebra: equations', perPaper: 3, asked: '5–9 for all algebra', learn: 'Linear and quadratic equations, roots and whole-number solutions', tip: 'Use the sum and product of roots before you solve.', practise: 'Do 30 past questions.', timed: '5 questions in 10 minutes, 3 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Missing the case where the discriminant is zero.' },
        { id: 'cat-functions', name: 'Algebra: functions, logs, inequalities', perPaper: 3, asked: '5–9 for all algebra', learn: 'Functions, modulus, logarithms, surds and largest or smallest values', tip: 'Sketch it, or test the ends of the range.', practise: 'Do 30 past questions.', timed: '4 questions in 9 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Forgetting that a log needs a positive number.' },
        { id: 'cat-progressions', name: 'Algebra: progressions', perPaper: 1, asked: '5–9 for all algebra', learn: 'Arithmetic and geometric progressions and special sums', tip: 'Write the first three terms and look.', practise: 'Do 15 past questions.', timed: '3 questions in 6 minutes, 2 right.', revise: 'Redo your wrong ones once.', mistake: 'Being one term out in the count.' },
        { id: 'cat-geometry', name: 'Geometry and mensuration', perPaper: 3, asked: '1–4', learn: 'Triangles, circles, polygons, solids and coordinates', tip: 'Draw it to scale. It often shows the answer.', practise: 'Do 30 past questions, drawing each.', timed: '4 questions in 10 minutes, 2 right.', revise: 'Write your formula sheet from memory each week.', mistake: 'Using similarity without checking the angles.' },
        { id: 'cat-numbers', name: 'Number system', perPaper: 2, asked: '1–3', learn: 'Factors, remainders, digits and divisibility', tip: 'Test small cases before you look for a theorem.', practise: 'Do 20 past questions.', timed: '3 questions in 7 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Leaving out 1 or the number itself as a factor.' },
        { id: 'cat-modern', name: 'Counting, probability and sets', perPaper: 2, asked: '0–5', learn: 'Permutations, combinations, probability and sets', tip: 'Count what is not wanted when that is shorter.', practise: 'Do 20 past questions.', timed: '3 questions in 7 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Counting the same arrangement twice.' },
      ],
    },
  ],
};
