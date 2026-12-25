import type { About, ExamConfig } from '../../engine/types';

/**
 * Yearly update: XLRI publishes a two-page "Quick Overview" PDF on
 * xatonline.in. Check the question counts and above all the number of free
 * skips, which changed from 8 to 12 for 2027. Then update `about`.
 */

const PART_1 = ['verbal', 'decision', 'quant'];
const marking = { correct: 1, wrong: -0.25 };

const about: About = {
  paper: 'From XLRI, for XAT 2027. XLRI writes “about” before every number of questions. The first three sections share 170 minutes; the minutes shown for them are our balanced split.',
  topics: 'the 2022 to 2026 papers, out of 26, 21, 28 and 20 questions',
  checked: '2026-12-25',
  sources: {
    overview: { name: 'XLRI, XAT 2027: a quick overview', url: 'https://xatonline.in/assets/pdf/xat-2027-overview.pdf' },
    bulletin: { name: 'XLRI, XAT 2027 bulletin', url: 'https://xatonline.in/assets/pdf/xat-bulletin-2027.pdf' },
    instructions: { name: 'XLRI, instructions for XAT 2026', url: 'https://xatonline.in/assets/pdf/Important_Instructions_XAT_2026.pdf' },
    cutoffs: { name: 'XLRI press release, cut-offs of 2025', url: 'https://xatonline.in/assets/pdf/Press_Release_XLRI%20Cutoffs.pdf' },
    mbau: { name: 'MBAUniverse, topics 2022 to 2026', url: 'https://www.mbauniverse.com/xat/pattern' },
    time: { name: 'T.I.M.E., XAT 2026', url: 'https://time4education.com/catanalysis/past-analyses/xat/2026' },
    pw: { name: 'Physics Wallah, XAT 2026', url: 'https://www.pw.live/mba/exams/xat-exam-analysis' },
    bullseye: { name: 'Hitbullseye, XAT 2026', url: 'https://mba.hitbullseye.com/xat/xat-2026-analysis.php' },
    toprankers: { name: 'Toprankers, XAT 2026', url: 'https://www.toprankers.com/xat-exam-analysis' },
  },
  facts: [
    { label: 'Date', text: 'Sunday, 3 January 2027. Results are due in the last week of January.', source: 'bulletin' },
    { label: 'Marks', text: '+1 for a right answer and −0.25 for a wrong one in the first three sections.', source: 'overview' },
    { label: 'Leaving questions', text: 'The first 12 unattempted questions across the first three sections are free. After that each one takes away 0.10. In 2026 only 8 were free.', source: 'overview' },
    { label: 'General Knowledge', text: '+1 for a right answer and nothing off for a wrong one, so answer all of them. Only XLRI uses this score, in its final selection.', source: 'overview' },
    { label: 'Time', text: '170 minutes for the first three sections together, then 10 minutes for General Knowledge.', source: 'overview' },
    { label: 'Moving between sections', text: 'In 2026 you could move freely between the first three sections until their time was over.', source: 'instructions' },
    { label: 'Options', text: 'Five for each question, one of them right (2026).', source: 'instructions' },
    { label: 'Language and calculator', text: 'English only. In 2026 there was an on-screen calculator in Quantitative Aptitude and Data Interpretation.', source: 'instructions' },
    { label: 'General Knowledge topics', text: '8 questions on static GK and 12 on current affairs.', source: 'overview' },
    { label: 'Extra time', text: 'Candidates with disabilities get 20 more minutes for every hour.', source: 'overview' },
    { label: 'XLRI cut-offs of 2025', text: 'Percentiles for the total and for each section, by programme, stream and gender. XLRI also has lower cut-offs for underprivileged communities, without giving numbers.', source: 'cutoffs' },
  ],
  estimates: [
    { label: 'How often each topic is asked', text: 'The range in MBAUniverse’s count of the papers of 2022 to 2026, checked against three analyses of 2026. Decision Making and General Knowledge are grouped by us.', sources: ['mbau', 'time', 'pw', 'bullseye'] },
    { label: 'Good attempts', text: 'The lowest and highest figure these sites gave for 2026.', sources: ['pw', 'bullseye', 'toprankers'] },
    { label: 'Marks for a percentile', text: 'For XAT 2026, out of 75, from two estimates made after the exam. No site gives them for each section.', sources: ['time', 'mbau'] },
    { label: 'Balanced split of time', text: 'Rounded from the times Physics Wallah suggests for each section.', sources: ['pw'] },
    { label: 'Pattern of 2025', text: 'The same as 2026, as listed by MBAUniverse.', sources: ['mbau'] },
    { label: 'Study steps, timed targets, order of attempt and mistakes', text: 'Our own advice. Ask someone who has done well in XAT to check it.', sources: [] },
  ],
  unverified: [
    'XLRI’s cut-offs for 2026. Sites give different numbers and we found no official notice.',
    'Marks for a percentile. XLRI doesn’t publish this.',
    'The exact number of questions in each section, until the day of the exam.',
    'Whether the calculator, the five options and free movement between sections stay the same in 2027.',
  ],
};

export const xat: ExamConfig = {
  id: 'xat',
  name: 'XAT',
  pattern: { id: '2027', name: '2027: 12 free skips' },
  older: [{ id: '2026', name: '2025 and 2026: 8 free skips', changes: {}, freeSkips: 8 }],
  // Leaving 12 of 75 is free, but good attempts in 2026 were put at 41 to 60.
  fullAttempt: 0.65,
  guided: true,
  skips: { free: 12, marks: 0.1, sections: PART_1 },
  sharedClock: { sections: PART_1, minutes: 170 },
  guess: { marking, note: 'With five options, a blind guess breaks even. Once you have left 12, a guess is better than another blank, because blanks then cost 0.10. In General Knowledge, always guess.' },
  targetNote: 'Out of 75: General Knowledge doesn’t count towards the percentile.',
  realExamNote: 'Use your scorecard: choose “Only marks” below and add your percentiles.',
  calls: {
    title: 'XLRI cut-offs',
    note: 'Official percentiles that XLRI asked for in 2025. They change every year.',
    sections: PART_1,
    categories: ['Male, engineer', 'Female, engineer', 'Male, non-engineer', 'Female, non-engineer'],
    rows: [
      { name: 'XLRI Business Management', url: about.sources.cutoffs.url, needs: { 'Male, engineer': [96, 84, 84, 88], 'Female, engineer': [91, 80, 80, 82], 'Male, non-engineer': [96, 84, 84, 88], 'Female, non-engineer': [91, 80, 80, 82] } },
      { name: 'XLRI Human Resource Management', url: about.sources.cutoffs.url, needs: { 'Male, engineer': [95, 90, 87, 83], 'Female, engineer': [90, 85, 80, 73], 'Male, non-engineer': [93, 90, 87, 76], 'Female, non-engineer': [87, 85, 80, 68] } },
    ],
  },
  percentiles: {
    year: '2026',
    total: [
      { percentile: 90, marks: 26.5, low: 25, high: 27.5 },
      { percentile: 95, marks: 30, low: 28, high: 31.3 },
      { percentile: 99, marks: 36.5, low: 34, high: 38.4 },
    ],
  },
  about,
  sections: [
    {
      id: 'verbal',
      name: 'Verbal Ability and Logical Reasoning',
      shortName: 'Verbal',
      aliases: ['va and lr', 'va lr', 'valr', 'va', 'varc', 'verbal and logical ability', 'verbal ability', 'verbal ability logical reasoning', 'verbal and logical reasoning'],
      icon: 'language',
      questionCount: 26,
      durationMinutes: 57,
      marking,
      goodAttempts: [{ year: '2026', from: 13, to: 21, of: 26 }],
      method: { practise: 'Do 20 past XAT questions of this type and write why each wrong option is wrong.', timed: 'Do 10 questions in 20 minutes. Aim for 7 right.', revise: 'Go over your reasons again after 3 days, then after 10.' },
      topics: [
        { id: 'xat-rc', name: 'Reading comprehension', perPaper: 15, asked: '12–15', learn: 'Dense passages of 300 to 550 words on philosophy, society and business: main idea, inference and what the author would accept', tip: 'XAT options are close. Decide what the author claims before you look at them.', practise: 'Do 2 past XAT passages a day, writing the line that supports each answer.', timed: 'One 3-question passage in 7 minutes, 2 right.', revise: 'Reread your wrong passages after a week, options covered.', mistake: 'Choosing an option that is true but that the passage never says.' },
        { id: 'xat-cr', name: 'Critical reasoning', perPaper: 3, asked: '3–6', speed: 'quick', learn: 'Conclusion, assumption, strengthen and weaken, and which option best contradicts', tip: 'Put the argument in one line first: this, therefore that.', practise: 'Do 30 questions, writing the argument in one line each time.', timed: '5 questions in 8 minutes, 4 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Bringing in outside knowledge to save an option you like.' },
        { id: 'xat-poem', name: 'Poem', perPaper: 2, asked: '2–3', speed: 'slow', learn: 'Short modern poems: mood, image and what is left unsaid', tip: 'Read it twice, once for the story and once for the feeling, before the questions.', practise: 'Read one short poem a day and write its point in a sentence.', timed: 'One poem with 2 questions in 5 minutes, 1 right.', revise: 'Go back to poems from past papers once.', mistake: 'Taking every image literally.' },
        { id: 'xat-grammar', name: 'Grammar', perPaper: 2, asked: '2–3', speed: 'quick', learn: 'Correct and incorrect sentences: agreement, modifiers, parallel form and prepositions', tip: 'Check verb, pronoun and modifier in that order.', practise: 'Do 30 questions and name the rule each time.', timed: '5 questions in 5 minutes, 4 right.', revise: 'Reread your list of rules after 3 days, then after 10.', mistake: 'Going by what sounds right.' },
        { id: 'xat-jumbles', name: 'Para jumbles', perPaper: 2, asked: '2', learn: 'Openers, pronouns, connectors and order of time', tip: 'Find two sentences that must sit together, then test the options.', practise: 'Do 20 sets.', timed: '2 questions in 4 minutes, 1 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Fixing the first sentence too soon.' },
        { id: 'xat-vocab', name: 'Vocabulary and fill in the blanks', perPaper: 1, asked: '1–2', speed: 'quick', learn: 'Words in context, and passages with four blanks', tip: 'Start with the blank you are surest of and strike out options.', practise: 'Do 20 multi-blank questions and learn words in sentences.', timed: '3 questions in 4 minutes, 2 right.', revise: 'Test missed words after a day and a week.', mistake: 'Checking only the first blank.' },
        { id: 'xat-visual', name: 'Cartoon or picture', perPaper: 1, asked: '0–1', speed: 'quick', learn: 'What a cartoon criticises, and how', tip: 'Name the target of the joke before you read the options.', practise: 'Look at one editorial cartoon a day and write its point.', timed: '1 question in 2 minutes.', revise: 'No need: keep the daily habit.', mistake: 'Describing the picture instead of its point.' },
      ],
    },
    {
      id: 'decision',
      name: 'Decision Making',
      shortName: 'Decisions',
      aliases: ['dm', 'decision', 'decision making dm'],
      icon: 'reasoning',
      questionCount: 21,
      durationMinutes: 53,
      marking,
      goodAttempts: [{ year: '2026', from: 12, to: 19, of: 21 }],
      method: { practise: 'Solve 10 past XAT caselets. For each question write who gains and who loses from your choice.', timed: 'Do 3 caselets of 3 questions in 22 minutes. Aim for 6 right.', revise: 'Reread the caselets you got wrong after 3 days, and argue for the right option.' },
      topics: [
        { id: 'xat-dm-business', name: 'Business and ethics cases', perPaper: 6, asked: 'about 2 of the 7 sets', learn: 'Growth against ethics, stakeholders, and short-term against long-term choices', tip: 'Prefer the option that solves the stated problem, is fair and can really be done.', practise: 'Solve 6 past cases, listing the people affected before you answer.', timed: 'One case with 3 questions in 7 minutes, 2 right.', revise: 'Argue for the official answer to each wrong one after 3 days.', mistake: 'Choosing the noblest option even when it doesn’t solve the problem.' },
        { id: 'xat-dm-people', name: 'People and HR cases', perPaper: 6, asked: 'about 2 of the 7 sets', learn: 'Conflict at work, hiring, fairness, motivation and different generations', tip: 'Look for facts first, talk to people second, punish last.', practise: 'Solve 6 past cases on teams and hiring.', timed: 'One case with 3 questions in 7 minutes, 2 right.', revise: 'Redo wrong cases after a week.', mistake: 'Deciding on the basis of one side of the story.' },
        { id: 'xat-dm-policy', name: 'Institutions and policy', perPaper: 6, asked: 'about 2 of the 7 sets', learn: 'Colleges, committees, rules and exceptions', tip: 'Ask what happens if everyone is given this exception.', practise: 'Solve 6 past cases on rules and admissions.', timed: 'One case with 3 questions in 7 minutes, 2 right.', revise: 'Redo wrong cases after a week.', mistake: 'Bending a rule for one person without a reason in the text.' },
        { id: 'xat-dm-personal', name: 'Personal choices', perPaper: 3, asked: 'about 1 of the 7 sets', learn: 'Career, family and money decisions of one person', tip: 'Use the person’s stated priorities, not your own.', practise: 'Solve 4 past cases.', timed: 'One case with 3 questions in 7 minutes, 2 right.', revise: 'Redo wrong cases after a week.', mistake: 'Answering as yourself.' },
        { id: 'xat-dm-quant', name: 'Quantitative decisions', perPaper: 0, asked: 'none in 2026, common before', speed: 'slow', learn: 'Allocation, costs and conditions that must all be met', tip: 'Write the conditions as a table before you try any option.', practise: 'Solve 4 sets from older papers.', timed: 'One set with 3 questions in 9 minutes, 2 right.', revise: 'Redo wrong sets once.', mistake: 'Starting with the options instead of the conditions.' },
      ],
    },
    {
      id: 'quant',
      name: 'Quantitative Aptitude and Data Interpretation',
      shortName: 'Quant and DI',
      aliases: ['qa and di', 'qa di', 'qadi', 'quant', 'qa', 'quantitative ability and data interpretation', 'quantitative aptitude data interpretation', 'quantitative ability data interpretation'],
      icon: 'maths',
      questionCount: 28,
      durationMinutes: 60,
      marking,
      goodAttempts: [{ year: '2026', from: 14, to: 20, of: 28 }],
      method: { practise: 'Solve 30 past XAT questions on it, easy ones first.', timed: 'Do 10 questions in 20 minutes. Skip any that takes over 3.', revise: 'Redo your wrong ones after 3 days, then after 10, without looking.' },
      topics: [
        { id: 'xat-di', name: 'Data interpretation', perPaper: 9, asked: '6–13', learn: 'Sets of 3 on tables, sunburst and mixed charts, and logic with data', tip: 'Read all three questions before you touch the data. One is often easy.', practise: 'Solve 2 past sets a day.', timed: 'One set of 3 in 7 minutes, 2 right.', revise: 'Redo wrong sets after a week.', mistake: 'Finishing a hard set when two easy questions wait elsewhere.' },
        { id: 'xat-arithmetic', name: 'Arithmetic', perPaper: 4, asked: '3–6', speed: 'quick', learn: 'Percentage, profit, ratio, time and work, speed and distance', tip: 'Speed and distance came three times in 2026, so start there.', practise: 'Do 30 past questions.', timed: '5 questions in 9 minutes, 4 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Setting up long equations where a number would do.' },
        { id: 'xat-geometry', name: 'Geometry, mensuration, trigonometry', perPaper: 5, asked: '2–6', learn: 'Triangles, circles, solids, heights and coordinates', tip: 'Draw a clean figure and mark every length you know.', practise: 'Do 30 past questions, drawing each one.', timed: '5 questions in 12 minutes, 3 right.', revise: 'Write your formula sheet from memory each week.', mistake: 'Trusting a figure that is not to scale.' },
        { id: 'xat-numbers', name: 'Numbers', perPaper: 4, asked: '1–7', learn: 'Remainders, factors, digits and integer solutions', tip: 'Try small numbers first. A pattern often shows by the third.', practise: 'Do 25 past questions.', timed: '4 questions in 9 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Hunting for a theorem when testing the options is quicker.' },
        { id: 'xat-algebra', name: 'Algebra and functions', perPaper: 3, asked: '2–5', learn: 'Equations, inequalities, progressions, logs and functions', tip: 'Put in easy values to rule out options.', practise: 'Do 25 past questions.', timed: '4 questions in 8 minutes, 3 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Dividing by something that may be zero.' },
        { id: 'xat-modern', name: 'Probability, counting and sets', perPaper: 2, asked: '1–2', learn: 'Probability, permutations, combinations and three-set Venn diagrams', tip: 'Count what is not wanted when that is shorter.', practise: 'Do 20 past questions.', timed: '3 questions in 7 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Counting the same case twice.' },
        { id: 'xat-sufficiency', name: 'Data sufficiency', perPaper: 1, asked: '1–2', speed: 'quick', learn: 'Whether each statement is enough, alone or together', tip: 'Judge each statement alone before you join them.', practise: 'Do 15 questions.', timed: '2 questions in 4 minutes, 1 right.', revise: 'Redo your wrong ones once.', mistake: 'Solving to the end when you only need to know if you could.' },
      ],
    },
    {
      id: 'gk',
      name: 'General Knowledge',
      shortName: 'GK',
      aliases: ['general knowledge gk', 'general awareness'],
      icon: 'awareness',
      separate: 'Not in your score or percentile. Only XLRI uses it, in its final selection.',
      questionCount: 20,
      durationMinutes: 10,
      marking: { correct: 1, wrong: 0 },
      goodAttempts: [{ year: '2026', from: 10, to: 14, of: 20 }],
      method: { practise: 'Answer 40 questions and add misses to a one-page note.', timed: 'Answer 20 questions in 8 minutes, leaving none blank.', revise: 'Read the note on each of the last 3 days.' },
      topics: [
        { id: 'xat-gk-business', name: 'Current affairs: business and economy', perPaper: 4, asked: '12 for all current affairs', learn: 'Companies, mergers, heads, budget and RBI news of the last year', tip: 'Read one business summary a day.' },
        { id: 'xat-gk-news', name: 'Current affairs: India and the world', perPaper: 4, asked: '12 for all current affairs', learn: 'Summits, elections, reports, science and space', tip: 'Revise month by month, newest first.' },
        { id: 'xat-gk-people', name: 'Current affairs: people, awards, sports', perPaper: 4, asked: '12 for all current affairs', learn: 'Award winners, people in the news and big tournaments', tip: 'Learn the winner, the field and the year together.' },
        { id: 'xat-gk-static-business', name: 'Static GK: business terms and companies', perPaper: 4, asked: '8 for all static GK', learn: 'Founders, brands, headquarters, taglines and business words', tip: 'Group them by industry.' },
        { id: 'xat-gk-static', name: 'Static GK: geography, history, culture', perPaper: 4, asked: '8 for all static GK', learn: 'Places, books, science basics, history and the arts', tip: 'Never leave one blank: there is no penalty here.' },
      ],
    },
  ],
};
