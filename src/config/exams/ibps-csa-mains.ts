import type { ExamConfig } from '../../engine/types';
import { ibpsCsa2025 } from '../cutoffs/ibps-csa-2025';

/**
 * Pattern: section D of the IBPS notification CRP CSA-XVI, 1 August 2026
 * (questions, marks, minutes, the quarter penalty, a cut-off in every section).
 * Later corrigenda, up to 23 December 2026, change only the vacancies.
 *
 * `groups` is not in the notification, which gives only section totals. The
 * 2025 paper had 2-mark and 1-mark questions in the numbers below, and only
 * this split adds up to the 2026 totals.
 *
 * `perPaper` is an estimate from published analyses of the 29 November and
 * 2 December 2025 papers, scaled to 40 questions.
 */

const QUARTER = -0.25;
/** An average question when `marks` are spread over `questions`. */
const spread = (marks: number, questions: number) => ({ correct: marks / questions, wrong: (marks / questions) * QUARTER });

const NOTICE = 'https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf';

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
      // From news reports of the CRP Clerks-XIV notification; the original is no longer online.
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
  rules: [
    'A wrong answer loses a quarter of that question’s marks.',
    'Some questions carry 2 marks and the rest 1, so the same number of right answers can give different scores.',
    'You must clear a minimum in every section and in total. IBPS decides them after the exam.',
    'Only your Mains marks count for selection.',
  ],
  targetNote: 'Last year’s cut-off for your state and category is a good guide.',
  realExamNote: 'IBPS shares scores only after allotment, normalised and out of 100. So use your attempts and your best estimate of right answers, and leave marks blank.',
  cutoffs: ibpsCsa2025,
  source: { name: 'IBPS notification CRP CSA-XVI', url: NOTICE, checked: '2026-12-24' },
  attemptsNote: 'Good attempts are from Guidely, Physics Wallah and PracticeMock’s analyses of the 2025 papers, scaled to your number of questions. They are not official.',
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
      goodAttempts: { from: 15, to: 25, of: 40 },
      method: {
        practise: 'Answer 50 questions on it, and add every miss to a one-page note.',
        timed: 'Do 40 mixed questions in 15 minutes. Skip at once what you don’t know.',
        revise: 'Test yourself from the note after 3 days, 10 days and a month.',
      },
      topics: [
        { id: 'banking', name: 'Banking and RBI', perPaper: 7, learn: 'RBI’s role and rates, types of banks and accounts, payment systems, NPAs, priority sector and recent RBI circulars', tip: 'Learn what each rate and body does, then link every RBI news item to it.' },
        { id: 'finance', name: 'Finance, insurance and taxes', perPaper: 5, learn: 'SEBI, mutual funds, insurance and pensions, GST, budget terms and bond basics', tip: 'Make a table of regulators: who they are, what they control and what changed this year.' },
        { id: 'national-news', name: 'National and world news', perPaper: 6, learn: 'The last 6 to 8 months: summits, reports and indexes, agreements, and who published what', tip: 'For each report, learn who publishes it and where India stands. These are asked again and again.' },
        { id: 'schemes', name: 'Government schemes', perPaper: 4, learn: 'Aim, ministry, amount and launch year of the main schemes, and this year’s changes', tip: 'Learn four facts for each scheme: ministry, who it helps, how much, and since when.' },
        { id: 'people-awards', name: 'Appointments, awards and books', perPaper: 4, learn: 'New heads of banks and bodies, national and world awards, and prize-winning books', tip: 'Keep one running list and revise only the last 6 months of it.' },
        { id: 'sports', name: 'Sports', perPaper: 2, learn: 'Winners, venues and mascots of this year’s events, and trophies by sport', tip: 'Note the winner, the runner-up and the venue for each big event.' },
        { id: 'places', name: 'Static GK: places and headquarters', perPaper: 6, learn: 'Capitals, currencies, headquarters, parks, dams, GI tags and places in the news', tip: 'When a place is in the news, learn its park, river and speciality with it.' },
        { id: 'days-bodies', name: 'Important days and organisations', perPaper: 6, learn: 'Days with this year’s themes, and the founding, members and heads of major bodies', tip: 'Learn days month by month, and only the themes of the last year.' },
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
      goodAttempts: { from: 23, to: 31, of: 40 },
      method: {
        practise: 'Do 40 Mains-level questions of this type. For each miss, write why the right option fits.',
        timed: 'Do 15 questions in 12 minutes. Aim for 12 right.',
        revise: 'Go back over your list of misses after 3 days, 10 days and a month.',
      },
      topics: [
        { id: 'reading', name: 'Reading comprehension', perPaper: 16, learn: 'Main idea, inference, tone, and vocabulary in context, on economy and science passages', tip: 'Read one editorial a day. In the test, find the line that proves each answer before you mark it.' },
        { id: 'cloze', name: 'Cloze test', perPaper: 5, learn: 'Grammar clues, linking words, and replacing a wrong word in the passage', tip: 'Read the whole passage once before you touch the blanks.' },
        { id: 'errors', name: 'Error and correct sentences', perPaper: 5, learn: 'Subject and verb, tense, prepositions, articles, modifiers, and sentences with two errors', tip: 'Check in order: subject and verb, tense, preposition, article. Then stop.' },
        { id: 'word-usage', name: 'Word usage and word swap', perPaper: 4, learn: 'Words with several meanings, wrong words in a sentence, and swapping words into place', tip: 'Decide what part of speech each gap needs before you look at meaning.' },
        { id: 'rearrangement', name: 'Sentence rearrangement', perPaper: 3, learn: 'Opening sentences, linking words, pronouns and order of events', tip: 'Find the opening sentence, then a pair that must sit together.' },
        { id: 'connectors', name: 'Connectors and starters', perPaper: 3, learn: 'Joining two sentences with although, despite, given that, which and -ing openings', tip: 'First decide the link: contrast, cause or addition. Then rule out the rest.' },
        { id: 'match-columns', name: 'Match the columns', perPaper: 3, learn: 'Joining sentence halves by grammar first and meaning second', tip: 'Start with the half that has only one possible partner.' },
        { id: 'phrase', name: 'Phrase replacement', perPaper: 1, learn: 'Phrasal verbs, idioms and fixed phrases in a sentence', tip: 'Say your own version first, then look for it in the options.' },
      ],
    },
    {
      id: 'reasoning',
      name: 'Reasoning Ability',
      shortName: 'Reasoning',
      aliases: ['reasoning ability and computer aptitude', 'reasoning and computer aptitude', 'logical reasoning'],
      icon: 'reasoning',
      questionCount: 40,
      durationMinutes: 35,
      marking: spread(60, 40),
      groups: [{ count: 20, marks: 2 }, { count: 20, marks: 1 }],
      goodAttempts: { from: 18, to: 27, of: 40 },
      method: {
        practise: 'Solve 8 Mains-level sets of this type without a clock. Redraw the ones that went wrong.',
        timed: 'Do 4 sets in 25 minutes, choosing the easiest first.',
        revise: 'Redo your wrong ones after 3 days, then after 10.',
      },
      topics: [
        { id: 'puzzles', name: 'Puzzles: floors, boxes, years', perPaper: 10, learn: 'Floor and flat, box, month or year, age and three-variable puzzles', tip: 'Read all the clues first. Start with the one that fixes a place, and draw every possible case.' },
        { id: 'seating', name: 'Seating arrangement', perPaper: 5, learn: 'Rows facing both ways, circles facing in and out, uncertain numbers, with an extra variable', tip: 'Mark which way each person faces before you place the next one.' },
        { id: 'coding', name: 'Coding-decoding with conditions', perPaper: 5, learn: 'Table and condition codes, and new-pattern sentence codes', tip: 'Write the conditions in order, then apply them one at a time to each letter.' },
        { id: 'critical', name: 'Critical reasoning', perPaper: 6, learn: 'Assumption, inference, cause and effect, course of action, and strong or weak arguments', tip: 'Use only what the statement says. If an option needs outside knowledge, drop it.' },
        { id: 'input-output', name: 'Machine input-output', perPaper: 4, learn: 'Number, word and mixed shifting, with two changes in one step', tip: 'Compare the first and last steps, then find what one step changes.' },
        { id: 'data-sufficiency', name: 'Data sufficiency', perPaper: 3, learn: 'Deciding whether statements are enough, in seating, blood relations and direction questions', tip: 'Test each statement alone before you join them, and don’t work out the full answer.' },
        { id: 'blood-relations', name: 'Blood relations, coded', perPaper: 3, learn: 'Family trees from symbols, and longer relation passages', tip: 'Turn each symbol into words once, then draw the tree with + for male and − for female.' },
        { id: 'directions', name: 'Directions, coded', perPaper: 2, learn: 'Coded turns and distances, final direction and shortest path', tip: 'Sketch the path with north at the top. Decode as you draw.' },
        { id: 'syllogism', name: 'Syllogism and inequality', perPaper: 1, learn: 'Only a few, possibility cases, either-or, and coded inequalities', tip: 'Rare in the 2025 papers but common in mocks. Learn the possibility cases and move on.' },
        { id: 'word-number', name: 'Word and number questions', perPaper: 1, learn: 'Meaningful words, digit changes and letter gaps', tip: 'Quick single questions. Do them before you start a puzzle.' },
      ],
    },
    {
      id: 'quantitative-aptitude',
      name: 'Quantitative Aptitude',
      shortName: 'Quant',
      aliases: ['maths', 'math', 'quantitative', 'numerical ability'],
      icon: 'maths',
      questionCount: 40,
      durationMinutes: 35,
      marking: spread(50, 40),
      groups: [{ count: 10, marks: 2 }, { count: 30, marks: 1 }],
      goodAttempts: { from: 10, to: 22, of: 35 },
      method: {
        practise: 'Solve 40 Mains-level questions, easy ones first, and note each formula you needed.',
        timed: 'Do 12 questions in 12 minutes. Skip any that takes over 90 seconds.',
        revise: 'Redo your wrong ones after 3 days, then after 10, without looking.',
      },
      topics: [
        { id: 'data-interpretation', name: 'Data interpretation: tables and charts', perPaper: 12, learn: 'Table, bar, line, pie and mixed charts, with missing values', tip: 'Read the questions before the chart, and estimate before you calculate.' },
        { id: 'caselet', name: 'Caselet DI', perPaper: 5, learn: 'Turning a paragraph into a table or Venn diagram', tip: 'Build the table first. The questions are easy once it is right.' },
        { id: 'number-series', name: 'Number series', perPaper: 4, learn: 'Missing and wrong numbers, two linked series, and statement-based series', tip: 'Check differences first, then multipliers with a small addition.' },
        { id: 'quadratic', name: 'Quadratic equations', perPaper: 4, learn: 'Factorising, comparing roots, and equations with an unknown coefficient', tip: 'Compare signs before you solve. It often gives the answer at once.' },
        { id: 'approximation', name: 'Approximation and simplification', perPaper: 3, learn: 'Rounding, percentages of numbers, squares, cubes and roots', tip: 'Know squares to 30 and cubes to 15. These are the fastest marks in the section.' },
        { id: 'quant-sufficiency', name: 'Data sufficiency', perPaper: 2, learn: 'Deciding whether statements are enough, and comparing two quantities', tip: 'Count unknowns and equations. You rarely need the final number.' },
        { id: 'percent-profit', name: 'Percentage, profit and interest', perPaper: 3, learn: 'Successive change, marked price, discount, and simple and compound interest', tip: 'Work from cost price = 100, and know fractions as percentages.' },
        { id: 'ratio-average', name: 'Ratio, average, ages and mixtures', perPaper: 2, learn: 'Ratio, partnership, average, age questions and alligation', tip: 'Learn the alligation cross and use it for mixtures, prices and averages.' },
        { id: 'time-work', name: 'Time and work, pipes', perPaper: 2, learn: 'Work together, efficiency, people leaving midway, pipes and leaks', tip: 'Take total work as the LCM of the days, then use units per day.' },
        { id: 'speed-distance', name: 'Speed, trains and boats', perPaper: 2, learn: 'Average and relative speed, trains, boats and streams', tip: 'Write upstream and downstream speeds first in every boat question.' },
        { id: 'mensuration-probability', name: 'Mensuration and probability', perPaper: 1, learn: 'Area and volume of common shapes, simple counting and probability', tip: 'Keep one formula sheet, and learn only the common cards, balls and dice types.' },
      ],
    },
  ],
};
