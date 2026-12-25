import type { About, ExamConfig } from '../../engine/types';
import { ibpsCsa2025 } from '../cutoffs/ibps-csa-2025';

/**
 * Yearly update: check the new notification and handout, move today's numbers
 * into `older`, change the sections, then `about` and its `checked` date.
 *
 * `perPaper` is our single estimate, used for ranking, and adds up to each
 * section's questions. `asked` is the range seen in the analyses of 2023, 2024
 * and 2025 listed in `about`, scaled to 40 questions.
 *
 * `groups` is not official: see `about.estimates`.
 */

const QUARTER = -0.25;
/** An average question when `marks` are spread over `questions`. */
const spread = (marks: number, questions: number) => ({ correct: marks / questions, wrong: (marks / questions) * QUARTER });

const about: About = {
  paper: 'From IBPS. Pattern of 2026.',
  topics: 'the 2023 to 2025 papers, out of 40 questions in each section',
  checked: '2026-12-24',
  sources: {
    handout: { name: 'IBPS Main exam handout, CSA-XVI (revised 21 Dec 2026)', url: 'https://www.ibps.in/index.php/information-handout-for-online-main-exam-for-crp-csa-xvi-english/' },
    notification: { name: 'IBPS notification CRP CSA-XVI (1 Aug 2026)', url: 'https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf' },
    corrigendum: { name: 'IBPS corrigendum (23 Dec 2026)', url: 'https://www.ibps.in/wp-content/uploads/Corrigendum-CRP-CSA_XVI_23.12.2026.pdf' },
    notification15: { name: 'IBPS notification CRP CSA-XV (2025)', url: 'https://www.ibps.in/wp-content/uploads/DetailedNotification_CRP_CSA_XV_Final_for_Website_12.9.2025.pdf' },
    cutoffs: { name: 'IBPS notice of 2 March 2026 (copy)', url: ibpsCsa2025.sourceUrl },
    guidely25: { name: 'Guidely, 2025', url: 'https://guidely.in/exams/bank-insurance/ibps-clerk-mains-exam-analysis' },
    pw25: { name: 'Physics Wallah, 2025', url: 'https://www.pw.live/banking/exams/ibps-clerk-mains-exam-analysis-2025' },
    pm25: { name: 'PracticeMock, 2025', url: 'https://www.practicemock.com/blog/ibps-clerk-mains-exam-analysis-2025/' },
    testbook25: { name: 'Testbook, 2025', url: 'https://testbook.com/news/ibps-clerk-mains-exam-analysis-2025/' },
    ga25: { name: 'Smartkeeda, GA questions of 2025', url: 'https://www.smartkeeda.com/blog/ga-questions-asked-in-ibps-clerk-mains-exam-2025' },
    ga25b: { name: 'KollegeApply, GA questions of 2025', url: 'https://news.kollegeapply.com/news/ibps-clerk-mains-2025-ga-questions-full-topic-wise-review' },
    pw24: { name: 'Physics Wallah, 2024', url: 'https://www.pw.live/banking/exams/ibps-clerk-mains-exam-analysis-2024-shift-1' },
    pm24: { name: 'PracticeMock, 2024', url: 'https://www.practicemock.com/blog/ibps-clerk-mains-exam-analysis-2024-13th-oct/' },
    olive24: { name: 'Oliveboard, 2024', url: 'https://www.oliveboard.in/blog/?p=198782' },
    pw23: { name: 'Physics Wallah, 2023', url: 'https://www.pw.live/banking/exams/ibps-clerk-mains-analysis-2023' },
    pm23: { name: 'PracticeMock, 2023', url: 'https://www.practicemock.com/blog/ibps-clerk-2023-mains-analysis-oct-7-all-shifts/' },
    fresh23: { name: 'FreshersNow, 2023', url: 'https://www.freshersnow.com/ibps-clerk-mains-exam-analysis-2023/' },
    olive: { name: 'Oliveboard, topic counts 2020 to 2025', url: 'https://www.oliveboard.in/blog/ibps-clerk-topic-wise-weightage/' },
  },
  facts: [
    { label: 'Questions, marks and time', text: 'As in the table above. The notification and the handout agree.', source: 'handout' },
    { label: 'Latest change', text: 'The corrigendum of 23 December 2026 changes only the vacancies.', source: 'corrigendum' },
    { label: 'Wrong answers', text: 'A quarter of that question’s marks is taken away. A blank question loses nothing.', source: 'handout' },
    { label: 'Options', text: 'Five for every question.', source: 'handout' },
    { label: 'Timing', text: 'Each section has its own clock. You can move between questions only within that time, and you can’t submit before the whole time is over.', source: 'handout' },
    { label: 'Section order', text: 'Not fixed. IBPS marks its own table “not by sequence”.', source: 'notification' },
    { label: 'Language', text: 'General English is in English. The other three are in English and Hindi, and in the state’s language where IBPS lists one.', source: 'handout' },
    { label: 'Computer aptitude', text: 'Not a separate test, but IBPS says Reasoning Ability also judges your “aptitude/knowledge for working with computer”.', source: 'handout' },
    { label: 'Cut-offs', text: 'You need a minimum score in each section and also in total.', source: 'handout' },
    { label: 'Scores', text: 'Scores of different sessions are normalised by the equi-percentile method, to two decimals. The total of 200 is then converted to 100.', source: 'notification' },
    { label: 'Selection', text: 'Only Main exam marks count for the final merit list.', source: 'notification' },
    { label: 'Local language test', text: 'Taken after Mains and before joining. You must pass, but it adds no marks. Not needed if your Class 10 or higher mark sheet shows you studied the language.', source: 'notification' },
    { label: 'Cut-offs of 2025', text: 'Lowest score provisionally allotted, by state and category, out of 100. Chandigarh was on hold.', source: 'cutoffs' },
    { label: 'Pattern of 2025', text: '155 questions, 200 marks, 120 minutes. Quantitative Aptitude had 35 questions in 30 minutes.', source: 'notification15' },
  ],
  estimates: [
    {
      label: 'Questions of 2 marks and 1 mark',
      text: 'From 2025 paper analysis, not official. Guidely reports 20 two-mark questions in Reasoning, 15 in Quant and 10 in Awareness in 2025. For 2026 we assume 20, 10 and 10, the only split that fits the official section totals. The app uses it to show how low or high a score could be.',
      sources: ['guidely25'],
    },
    { label: 'How often each topic is asked', text: 'The range across analyses of the 2023, 2024 and 2025 papers, scaled to 40 questions. These are students’ memories, collected by coaching sites.', sources: ['guidely25', 'pw25', 'pm25', 'testbook25', 'pw24', 'pm24', 'olive24', 'pw23', 'pm23', 'fresh23', 'olive'] },
    { label: 'Awareness topics', text: 'Counted by us from two lists of questions that students remembered from the 2025 paper.', sources: ['ga25', 'ga25b'] },
    { label: 'Good attempts', text: 'The lowest and highest figure that these sites gave for each section, in each year.', sources: ['guidely25', 'pw25', 'pm25', 'pw24', 'pm24', 'olive24', 'pw23', 'fresh23'] },
    { label: 'Pattern of 2024 and earlier', text: '190 questions, 200 marks, 160 minutes, as listed by Physics Wallah. The 2-mark split shown for it is ours.', sources: ['pw24'] },
    { label: 'Study steps, timed targets, order of attempt and mistakes', text: 'Our own advice. Ask someone who has cleared this exam to check it.', sources: [] },
  ],
  unverified: [
    'Marks of each question. IBPS gives only the total for each section.',
    'Section cut-offs. IBPS applies them, but we found no official list of the numbers.',
    'Cut-offs before 2025. The official lists are no longer online, so they are left out.',
    'The exam date. IBPS’s documents say only December 2026, so go by your call letter.',
    'How many computer questions to expect. No analysis we read counted any from 2023 to 2025.',
    'How Main exam scores are worked out beyond the notification. IBPS’s page on arriving at scores covers only the Preliminary exam.',
  ],
};

export const ibpsCsaMains: ExamConfig = {
  id: 'ibps-csa-mains',
  name: 'IBPS CSA Mains',
  pattern: { id: '2026', name: '2026: 160 questions, 125 minutes' },
  older: [
    {
      id: '2025',
      name: '2025: 155 questions, 120 minutes',
      changes: {
        'quantitative-aptitude': { questionCount: 35, durationMinutes: 30, marking: spread(50, 35), groups: [{ count: 15, marks: 2 }, { count: 20, marks: 1 }] },
      },
    },
    {
      id: '2024',
      name: '2024 and earlier: 190 questions, 160 minutes',
      changes: {
        'general-awareness': { questionCount: 50, durationMinutes: 35, marking: spread(50, 50), groups: undefined },
        reasoning: { questionCount: 50, durationMinutes: 45, marking: spread(60, 50), groups: [{ count: 10, marks: 2 }, { count: 40, marks: 1 }] },
        'quantitative-aptitude': { questionCount: 50, durationMinutes: 45, marking: spread(50, 50), groups: undefined },
      },
    },
  ],
  // Good attempts in 2025 were put at 43% to 65% of the paper.
  fullAttempt: 0.55,
  sectionCutoffs: true,
  shortName: 'IBPS CSA',
  scaled: true,
  doubt: { source: 'From 2025 paper analysis, not official', what: 'some questions carry 2 marks and some 1' },
  guided: true,
  targetNote: 'Last year’s cut-off for your state and category is a rough guide.',
  realExamNote: 'IBPS shares scores only after allotment, and they are normalised. Until then, use your attempts and your best estimate of right answers. Once you have the scorecard, choose “Only marks” below.',
  cutoffs: ibpsCsa2025,
  about,
  sections: [
    {
      id: 'general-awareness',
      name: 'General / Financial Awareness',
      shortName: 'Awareness',
      aliases: ['ga', 'gk', 'general awareness', 'financial awareness', 'general and financial awareness', 'banking awareness', 'general knowledge'],
      icon: 'awareness',
      questionCount: 40,
      durationMinutes: 20,
      marking: spread(50, 40),
      groups: [{ count: 10, marks: 2 }, { count: 30, marks: 1 }],
      goodAttempts: [{ year: '2025', from: 15, to: 25, of: 40 }, { year: '2024', from: 25, to: 31, of: 50 }, { year: '2023', from: 20, to: 28, of: 50 }],
      method: {
        practise: 'Answer 50 questions on it, and add every miss to a one-page note.',
        timed: 'Do 20 questions in 8 minutes. Skip at once what you don’t know.',
        revise: 'Test yourself from the note after 3 days, 10 days and a month.',
      },
      topics: [
        { id: 'banking', name: 'Banking awareness', perPaper: 7, asked: '10–12 with financial awareness', speed: 'quick', learn: 'RBI’s role and rates, types of banks and accounts, payment systems, NPAs, priority sector and recent RBI circulars', tip: 'Learn what each rate and body does, then link every RBI news item to it.', practise: 'Answer 60 questions on RBI, accounts, payments and NPAs. Write the rule behind each miss.', timed: '20 questions in 8 minutes, 14 right.', revise: 'Redraw your table of rates, limits and bodies from memory after 3 days, then after 10.', mistake: 'Learning last year’s rates and limits. Check the date on every number.' },
        { id: 'finance', name: 'Financial awareness', perPaper: 5, asked: '10–12 with banking awareness', learn: 'SEBI, mutual funds, insurance and pensions, GST, budget terms and bond basics', tip: 'Make a table of regulators: who they are, what they control and what changed this year.', practise: 'Answer 40 questions on markets, insurance, pensions and tax.', timed: '15 questions in 6 minutes, 9 right.', revise: 'Explain each term in one line, without notes, after 3 days and after 10.', mistake: 'Mixing up who regulates what: SEBI, IRDAI, PFRDA and RBI.' },
        { id: 'national-news', name: 'Current affairs: national and world', perPaper: 6, asked: '13–17 for all current affairs', learn: 'The last 6 to 8 months: summits, reports and indexes, agreements, and who published what', tip: 'For each report, learn who publishes it and where India stands. These are asked again and again.', practise: 'Do one monthly quiz a day, newest month first.', timed: '20 questions in 7 minutes, 12 right.', revise: 'Go through a one-line summary of each month twice.', mistake: 'Reading a lot and never testing yourself.' },
        { id: 'schemes', name: 'Current affairs: government schemes', perPaper: 4, asked: '13–17 for all current affairs', learn: 'Aim, ministry, amount and launch year of the main schemes, and this year’s changes', tip: 'Learn four facts for each scheme: ministry, who it helps, how much, and since when.', practise: 'Fill a blank table of 30 schemes from memory, then check it.', timed: '15 questions in 6 minutes, 10 right.', revise: 'Refill only the wrong cells of the table after 3 days, then after 10.', mistake: 'Knowing the name but not the amount or age limit, which is what gets asked.' },
        { id: 'people-awards', name: 'Current affairs: people, awards, books', perPaper: 4, asked: '13–17 for all current affairs', speed: 'quick', learn: 'New heads of banks and bodies, national and world awards, and prize-winning books', tip: 'Keep one running list and revise only the last 6 months of it.', practise: 'Cover one column of your list and answer the other, 40 items a day.', timed: '20 questions in 6 minutes, 14 right.', revise: 'Read the list aloud on the two days before the exam.', mistake: 'Learning old appointments that have since changed.' },
        { id: 'sports', name: 'Current affairs: sports', perPaper: 2, asked: '13–17 for all current affairs', speed: 'quick', learn: 'Winners, venues and mascots of this year’s events, and trophies by sport', tip: 'Note the winner, the runner-up and the venue for each big event.', practise: 'Answer 25 questions on this year’s events.', timed: '10 questions in 3 minutes, 7 right.', revise: 'One look at your event table each week.', mistake: 'Forgetting the venue and the runner-up.' },
        { id: 'places', name: 'Static GK: places and headquarters', perPaper: 6, asked: '11–12 for all static GK', learn: 'Capitals, currencies, headquarters, parks, dams, GI tags and places in the news', tip: 'When a place is in the news, learn its park, river and speciality with it.', practise: 'Answer 50 questions, marking each place on a map.', timed: '20 questions in 7 minutes, 12 right.', revise: 'Redo your misses after 3 days, 10 days and a month.', mistake: 'Trying to learn every list. Start with places that were in this year’s news.' },
        { id: 'days-bodies', name: 'Static GK: days and organisations', perPaper: 6, asked: '11–12 for all static GK', speed: 'quick', learn: 'Days with this year’s themes, and the founding, members and heads of major bodies', tip: 'Learn days month by month, and only the themes of the last year.', practise: 'Answer 40 questions on days, themes and bodies.', timed: '20 questions in 6 minutes, 13 right.', revise: 'Say each month’s days from memory once a week.', mistake: 'Learning the date but not this year’s theme.' },
      ],
    },
    {
      id: 'english',
      name: 'General English',
      shortName: 'English',
      aliases: ['english language', 'english', 'verbal ability'],
      icon: 'language',
      questionCount: 40,
      durationMinutes: 35,
      marking: spread(40, 40),
      goodAttempts: [{ year: '2025', from: 23, to: 31, of: 40 }, { year: '2024', from: 19, to: 33, of: 40 }, { year: '2023', from: 20, to: 28, of: 40 }],
      method: {
        practise: 'Do 40 Mains-level questions of this type. For each miss, write why the right option fits.',
        timed: 'Do 15 questions in 12 minutes. Aim for 12 right.',
        revise: 'Go back over your list of misses after 3 days, 10 days and a month.',
      },
      topics: [
        { id: 'reading', name: 'Reading comprehension', perPaper: 15, asked: '10–16', learn: 'Main idea, inference, tone, and vocabulary in context, on economy and science passages', tip: 'Read one editorial a day. In the test, find the line that proves each answer before you mark it.', practise: 'Do 2 passages a day, and underline the line that proves each answer.', timed: 'One 8-question passage in 9 minutes, 6 right.', revise: 'Reread old passages a week later and answer again without looking at your marks.', mistake: 'Choosing what is true in life instead of what the passage says.' },
        { id: 'cloze', name: 'Cloze test', perPaper: 5, asked: '0–7', speed: 'quick', learn: 'Grammar clues, linking words, and replacing a wrong word in the passage', tip: 'Read the whole passage once before you touch the blanks.', practise: 'Do 10 passages, half of them the “replace the word” type.', timed: 'One 7-blank passage in 4 minutes, 6 right.', revise: 'Keep a list of word pairs that go together and test it weekly.', mistake: 'Filling blanks one by one without reading the whole passage.' },
        { id: 'errors', name: 'Error detection and correct sentences', perPaper: 5, asked: '3–7', speed: 'quick', learn: 'Subject and verb, tense, prepositions, articles, modifiers, and sentences with two errors', tip: 'Check in order: subject and verb, tense, preposition, article. Then stop.', practise: 'Do 60 questions and write the rule for each miss.', timed: '10 questions in 6 minutes, 7 right.', revise: 'Go over your list of rules after 3 days, then after 10.', mistake: 'Trusting your ear. If you can’t name the rule, mark “no error” only after the full check.' },
        { id: 'word-usage', name: 'Word usage, word swap, odd word', perPaper: 4, asked: '0–12', speed: 'quick', learn: 'Words with several meanings, wrong words in a sentence, and swapping words into place', tip: 'Decide what part of speech each gap needs before you look at meaning.', practise: 'Do 40 questions, and learn 10 words a day in sentences.', timed: '10 questions in 5 minutes, 8 right.', revise: 'Test the words you missed after a day, a week and a month.', mistake: 'Knowing one meaning of a word and stopping there.' },
        { id: 'rearrangement', name: 'Sentence rearrangement', perPaper: 3, asked: '0–6', learn: 'Opening sentences, linking words, pronouns and order of events', tip: 'Find the opening sentence, then a pair that must sit together.', practise: 'Do 15 sets, writing which pair gave the order away.', timed: 'One 5-question set in 6 minutes, 4 right.', revise: 'Redo your wrong sets after a week.', mistake: 'Starting the questions before the whole order is fixed: one slip costs the full set.' },
        { id: 'connectors', name: 'Connectors and starters', perPaper: 2, asked: '0–5', speed: 'quick', learn: 'Joining two sentences with although, despite, given that, which and -ing openings', tip: 'First decide the link: contrast, cause or addition. Then rule out the rest.', practise: 'Do 30 questions, sorting each link as contrast, cause or addition.', timed: '5 questions in 4 minutes, 4 right.', revise: 'Go over the list of connectors once a week.', mistake: 'Picking a join that is good grammar but changes the meaning.' },
        { id: 'match-columns', name: 'Match the columns', perPaper: 2, asked: '0–4', learn: 'Joining sentence halves by grammar first and meaning second', tip: 'Start with the half that has only one possible partner.', practise: 'Do 20 questions with three columns.', timed: '3 questions in 4 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Checking the meaning of every pair before ruling any out by grammar.' },
        { id: 'fillers', name: 'Fillers', perPaper: 2, asked: '0–5', speed: 'quick', learn: 'Single and double blanks, and one word that fits several sentences', tip: 'Fill the easier blank first and strike out options with it.', practise: 'Do 40 questions, half with two blanks.', timed: '10 questions in 5 minutes, 8 right.', revise: 'Test the words you missed after a day and a week.', mistake: 'Checking only the first blank.' },
        { id: 'phrase', name: 'Phrase replacement and idioms', perPaper: 2, asked: '0–5', speed: 'quick', learn: 'Phrasal verbs, idioms and fixed phrases in a sentence', tip: 'Say your own version first, then look for it in the options.', practise: 'Learn 10 idioms or phrasal verbs a day, and do 30 questions.', timed: '10 questions in 5 minutes, 7 right.', revise: 'Test the list after a day, a week and a month.', mistake: 'Reading an idiom word by word.' },
      ],
    },
    {
      id: 'reasoning',
      name: 'Reasoning Ability',
      shortName: 'Reasoning',
      aliases: ['reasoning ability and computer aptitude', 'reasoning and computer aptitude', 'reasoning and computer ability', 'logical reasoning'],
      icon: 'reasoning',
      questionCount: 40,
      durationMinutes: 35,
      marking: spread(60, 40),
      groups: [{ count: 20, marks: 2 }, { count: 20, marks: 1 }],
      goodAttempts: [{ year: '2025', from: 18, to: 27, of: 40 }, { year: '2024', from: 23, to: 30, of: 50 }, { year: '2023', from: 16, to: 24, of: 50 }],
      method: {
        practise: 'Solve 8 Mains-level sets of this type without a clock. Redraw the ones that went wrong.',
        timed: 'Do 4 sets in 25 minutes, choosing the easiest first.',
        revise: 'Redo your wrong ones after 3 days, then after 10.',
      },
      topics: [
        { id: 'puzzles', name: 'Puzzles: floors, boxes, years', perPaper: 10, asked: '6–15', speed: 'slow', learn: 'Floor and flat, box, month or year, age and three-variable puzzles', tip: 'Read all the clues first. Start with the one that fixes a place, and draw every possible case.', practise: 'Solve 3 sets a day of different types. Redraw any that went wrong.', timed: 'One 5-question set in 7 minutes. Leave it if nothing is fixed after 3.', revise: 'Solve your wrong sets again from a blank page after 3 days, then after 10.', mistake: 'Staying with a stuck puzzle. No single set is worth 10 minutes.' },
        { id: 'seating', name: 'Seating arrangement', perPaper: 5, asked: '4–8', speed: 'slow', learn: 'Rows facing both ways, circles facing in and out, uncertain numbers, with an extra variable', tip: 'Mark which way each person faces before you place the next one.', practise: 'Solve 2 sets a day: one row, one circle.', timed: 'One 5-question set in 7 minutes, all 5 right.', revise: 'Redo your wrong sets after 3 days, then after 10.', mistake: 'Mixing up left and right for people who face you.' },
        { id: 'coding', name: 'Coding-decoding with conditions', perPaper: 4, asked: '3–5', learn: 'Table and condition codes, row-based results, and new-pattern sentence codes', tip: 'Write the conditions in order, then apply them one at a time to each letter.', practise: 'Do 10 sets, ticking off each condition as you use it.', timed: 'One 5-question set in 5 minutes, 4 right.', revise: 'Redo your wrong sets after a week.', mistake: 'Stopping at the first condition that fits and missing a later one.' },
        { id: 'critical', name: 'Critical reasoning', perPaper: 7, asked: '6–8', learn: 'Assumption, inference, conclusion, cause and effect, course of action, and strong or weak arguments', tip: 'Use only what the statement says. If an option needs outside knowledge, drop it.', practise: 'Do 10 questions a day. Write why each wrong option is wrong.', timed: '7 questions in 7 minutes, 5 right.', revise: 'Go back over your reasons, not the answers, after a week.', mistake: 'Mixing up an assumption (needed before) and an inference (follows after).' },
        { id: 'input-output', name: 'Machine input-output', perPaper: 4, asked: '3–5', learn: 'Number, word and mixed shifting, with two changes in one step', tip: 'Compare the first and last steps, then find what one step changes.', practise: 'Do 10 sets, writing the rule in words before you answer.', timed: 'One 5-question set in 6 minutes, all right.', revise: 'Redo 2 old sets a week.', mistake: 'Guessing the rule from one step without testing it on the next.' },
        { id: 'data-sufficiency', name: 'Data sufficiency', perPaper: 2, asked: '0–4', learn: 'Deciding whether statements are enough, in seating, blood relations and direction questions', tip: 'Test each statement alone before you join them, and don’t work out the full answer.', practise: 'Do 30 questions across all three types.', timed: '4 questions in 5 minutes, 3 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Carrying a fact from the first statement into the second.' },
        { id: 'blood-relations', name: 'Blood relations, coded', perPaper: 2, asked: '0–5', speed: 'quick', learn: 'Family trees from symbols, and longer relation passages', tip: 'Turn each symbol into words once, then draw the tree with + for male and − for female.', practise: 'Do 30 coded questions and 5 passages.', timed: '5 questions in 5 minutes, 4 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Assuming someone is male or female from the name.' },
        { id: 'directions', name: 'Directions, coded', perPaper: 2, asked: '0–5', speed: 'quick', learn: 'Coded turns and distances, final direction and shortest path', tip: 'Sketch the path with north at the top. Decode as you draw.', practise: 'Do 25 coded questions.', timed: '3 questions in 3 minutes, all right.', revise: 'Redo your wrong ones after a week.', mistake: 'Answering “A from B” when the question asks “B from A”.' },
        { id: 'syllogism', name: 'Syllogism', perPaper: 1, asked: '0–3', speed: 'quick', learn: 'Only a few, possibility cases and either-or', tip: 'Not seen in 2025, but common in mocks and earlier papers.', practise: 'Do 30 questions with four statements.', timed: '5 questions in 3 minutes, all right.', revise: 'Do 5 questions a week to stay sharp.', mistake: 'Calling a conclusion false when it is only possible.' },
        { id: 'inequality', name: 'Inequality, coded', perPaper: 1, asked: '0–2', speed: 'quick', learn: 'Coded symbols, combined statements and either-or cases', tip: 'Not seen in 2024 or 2025, but common in mocks. Write the decoded signs first.', practise: 'Do 30 coded questions.', timed: '5 questions in 3 minutes, all right.', revise: 'Do 5 questions a week to stay sharp.', mistake: 'Reading across a sign that changes direction.' },
        { id: 'word-number', name: 'Word, number and letter series', perPaper: 2, asked: '1–6', speed: 'quick', learn: 'Meaningful words, digit changes, letter gaps and series changed in steps', tip: 'Quick single questions. Do them before you start a puzzle.', practise: 'Do 30 mixed questions.', timed: '5 questions in 4 minutes, 4 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Miscounting positions. Write the numbers under the letters.' },
        { id: 'computer', name: 'Computer aptitude', perPaper: 0, asked: 'none counted, 2023 to 2025', speed: 'quick', learn: 'Logic gates and flowcharts, number systems, shortcuts, and basics of networks and security', tip: 'IBPS still says Reasoning tests this. Learn the basics in a day, and no more.', practise: 'Do 30 questions on basics, logic gates and number systems.', timed: '10 questions in 5 minutes, 8 right.', revise: 'One read of your one-page note in the last week.', mistake: 'Spending a week on something that may bring no questions.' },
      ],
    },
    {
      id: 'quantitative-aptitude',
      name: 'Quantitative Aptitude',
      shortName: 'Quant',
      aliases: ['maths', 'math', 'quantitative', 'numerical ability', 'quant aptitude'],
      icon: 'maths',
      questionCount: 40,
      durationMinutes: 35,
      marking: spread(50, 40),
      groups: [{ count: 10, marks: 2 }, { count: 30, marks: 1 }],
      goodAttempts: [{ year: '2025', from: 10, to: 22, of: 35 }, { year: '2024', from: 21, to: 31, of: 50 }, { year: '2023', from: 15, to: 27, of: 50 }],
      method: {
        practise: 'Solve 40 Mains-level questions, easy ones first, and note each formula you needed.',
        timed: 'Do 12 questions in 12 minutes. Skip any that takes over 90 seconds.',
        revise: 'Redo your wrong ones after 3 days, then after 10, without looking.',
      },
      topics: [
        { id: 'data-interpretation', name: 'Data interpretation: tables and charts', perPaper: 12, asked: '11–15', learn: 'Table, bar, line, pie and mixed charts, with missing values', tip: 'Read the questions before the chart, and estimate before you calculate.', practise: 'Solve 3 sets a day: a table, a chart and one with missing values.', timed: 'One 6-question set in 7 minutes, 5 right.', revise: 'Redo your wrong sets after 3 days, then after 10.', mistake: 'Working out exact values when the options are far apart.' },
        { id: 'caselet', name: 'Caselet DI', perPaper: 5, asked: '3–6', speed: 'slow', learn: 'Turning a paragraph into a table or Venn diagram', tip: 'Build the table first. The questions are easy once it is right.', practise: 'Do 10 caselets, checking your table before you answer.', timed: 'One 5-question set in 7 minutes, 4 right.', revise: 'Rebuild the table of your wrong ones after a week.', mistake: 'Starting to answer before the table is complete.' },
        { id: 'number-series', name: 'Number series', perPaper: 4, asked: '2–5', speed: 'quick', learn: 'Missing and wrong numbers, two linked series, and statement-based series', tip: 'Check differences first, then multipliers with a small addition.', practise: 'Do 10 a day, noting the pattern of each.', timed: '5 questions in 4 minutes, 4 right.', revise: 'Go over your list of patterns once a week.', mistake: 'Staying over a minute on one series. The next one may be easy.' },
        { id: 'quadratic', name: 'Quadratic equations', perPaper: 4, asked: '2–5', speed: 'quick', learn: 'Factorising, comparing roots, and equations with an unknown coefficient', tip: 'Compare signs before you solve. It often gives the answer at once.', practise: 'Do 40 questions, half with an unknown coefficient.', timed: '5 questions in 4 minutes, all right.', revise: 'Do 5 questions a week to stay quick.', mistake: 'Missing the case where the roots are equal or can’t be compared.' },
        { id: 'approximation', name: 'Approximation and simplification', perPaper: 3, asked: '0–6', speed: 'quick', learn: 'Rounding, percentages of numbers, squares, cubes and roots', tip: 'Know squares to 30 and cubes to 15. These are the fastest marks in the section.', practise: 'Do 15 a day without writing more than one line each.', timed: '5 questions in 3 minutes, all right.', revise: 'Say your tables, squares and cubes daily.', mistake: 'Rounding two numbers the same way, so the error doubles.' },
        { id: 'quant-sufficiency', name: 'Data sufficiency', perPaper: 2, asked: '0–4', learn: 'Deciding whether statements are enough, and comparing two quantities', tip: 'Count unknowns and equations. You rarely need the final number.', practise: 'Do 30 questions without working out the final answer.', timed: '3 questions in 4 minutes, 2 right.', revise: 'Redo your wrong ones after a week.', mistake: 'Solving fully instead of asking whether it could be solved.' },
        { id: 'percent-profit', name: 'Arithmetic: percentage, profit, interest', perPaper: 3, asked: '6–15 for all arithmetic', learn: 'Successive change, marked price, discount, and simple and compound interest', tip: 'Work from cost price = 100, and know fractions as percentages.', practise: 'Do 40 questions, easy ones first.', timed: '8 questions in 9 minutes, 6 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Taking discount on the cost price instead of the marked price.' },
        { id: 'ratio-average', name: 'Arithmetic: ratio, average, ages, mixtures', perPaper: 2, asked: '6–15 for all arithmetic', learn: 'Ratio, partnership, average, age questions and alligation', tip: 'Learn the alligation cross and use it for mixtures, prices and averages.', practise: 'Do 40 questions across the four types.', timed: '8 questions in 9 minutes, 6 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Adding ratios that are not on the same base.' },
        { id: 'time-work', name: 'Arithmetic: time and work, pipes', perPaper: 2, asked: '6–15 for all arithmetic', learn: 'Work together, efficiency, people leaving midway, pipes and leaks', tip: 'Take total work as the LCM of the days, then use units per day.', practise: 'Do 30 questions, always starting from total units.', timed: '6 questions in 7 minutes, 4 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Adding days instead of work done per day.' },
        { id: 'speed-distance', name: 'Arithmetic: speed, trains, boats', perPaper: 2, asked: '6–15 for all arithmetic', learn: 'Average and relative speed, trains, boats and streams', tip: 'Write upstream and downstream speeds first in every boat question.', practise: 'Do 30 questions: trains, boats and relative speed.', timed: '6 questions in 7 minutes, 4 right.', revise: 'Redo your wrong ones after 3 days, then after 10.', mistake: 'Averaging two speeds when the times are different.' },
        { id: 'mensuration-probability', name: 'Arithmetic: mensuration and probability', perPaper: 1, asked: '6–15 for all arithmetic', learn: 'Area and volume of common shapes, simple counting and probability', tip: 'Keep one formula sheet, and learn only the common cards, balls and dice types.', practise: 'Do 25 questions, half on each.', timed: '5 questions in 6 minutes, 3 right.', revise: 'Write the formula sheet from memory once a week.', mistake: 'Counting the same outcome twice.' },
      ],
    },
  ],
};
