import type { Result } from '../engine/types';

const t = (topicId: string, right: number, wrong: number, skipped: number) => ({ topicId, right, wrong, skipped });

const sscCgl: Result = {
  id: 'sample',
  examId: 'ssc-cgl-tier1',
  kind: 'mock',
  platform: 'Sample',
  name: 'Sample mock',
  date: '2026-01-15',
  createdAt: 0,
  rank: 2140,
  takers: 9800,
  percentile: 78.2,
  guesses: { total: 9, right: 3 },
  sections: [
    {
      sectionId: 'reasoning', total: 25, right: 19, wrong: 3, minutes: 14,
      topics: [t('analogy', 3, 0, 0), t('odd-one-out', 2, 0, 0), t('series', 2, 1, 0), t('coding', 3, 0, 0), t('blood-relations', 1, 0, 0), t('directions', 1, 0, 0), t('syllogism', 0, 2, 0), t('math-operations', 2, 0, 0), t('word-order', 1, 0, 0), t('ranking', 0, 0, 1), t('venn', 1, 0, 0), t('dice', 1, 0, 0), t('non-verbal', 2, 0, 2)],
    },
    {
      sectionId: 'general-awareness', total: 25, right: 11, wrong: 8, minutes: 9,
      topics: [t('history', 1, 2, 1), t('geography', 2, 1, 0), t('polity', 2, 1, 0), t('economy', 1, 0, 1), t('physics', 1, 0, 0), t('chemistry', 0, 1, 1), t('biology', 2, 1, 0), t('static-gk', 1, 2, 1), t('current-affairs', 1, 0, 2)],
    },
    {
      sectionId: 'quantitative-aptitude', total: 25, right: 13, wrong: 5, minutes: 15,
      topics: [t('number-system', 1, 1, 0), t('simplification', 1, 0, 0), t('percentage', 1, 0, 0), t('profit-loss', 2, 0, 0), t('ratio', 2, 0, 0), t('average', 1, 0, 0), t('interest', 1, 0, 0), t('time-work', 1, 0, 1), t('speed-distance', 1, 1, 0), t('algebra', 1, 1, 0), t('geometry', 0, 1, 2), t('mensuration', 0, 0, 2), t('trigonometry', 0, 1, 1), t('data-interpretation', 1, 0, 1)],
    },
    {
      sectionId: 'english', total: 25, right: 20, wrong: 4, minutes: 12,
      topics: [t('error-spotting', 1, 1, 0), t('sentence-improvement', 2, 0, 0), t('fill-blanks', 2, 0, 0), t('synonyms', 2, 0, 0), t('antonyms', 2, 0, 0), t('idioms', 0, 2, 0), t('one-word', 1, 0, 1), t('spelling', 2, 0, 0), t('voice', 1, 0, 0), t('narration', 1, 0, 0), t('para-jumbles', 1, 1, 0), t('cloze', 5, 0, 0)],
    },
  ],
};

const ibpsCsa: Result = {
  id: 'sample',
  examId: 'ibps-csa-mains',
  pattern: '2026',
  kind: 'mock',
  platform: 'Sample',
  name: 'Sample mock',
  date: '2026-12-10',
  createdAt: 0,
  rank: 1860,
  takers: 11200,
  percentile: 83.4,
  guesses: { total: 10, right: 3 },
  sections: [
    {
      sectionId: 'general-awareness', total: 40, right: 15, wrong: 8, marks: 16.25, minutes: 17,
      topics: [t('banking', 4, 1, 2), t('finance', 1, 2, 2), t('national-news', 2, 2, 2), t('schemes', 2, 0, 2), t('people-awards', 2, 1, 1), t('sports', 1, 0, 1), t('places', 1, 1, 4), t('days-bodies', 2, 1, 3)],
    },
    {
      sectionId: 'english', total: 40, right: 25, wrong: 6, minutes: 34,
      topics: [t('reading', 11, 2, 3), t('cloze', 4, 1, 0), t('errors', 2, 2, 1), t('word-usage', 3, 0, 1), t('rearrangement', 0, 1, 2), t('connectors', 2, 0, 1), t('match-columns', 2, 0, 1), t('phrase', 1, 0, 0)],
    },
    {
      sectionId: 'reasoning', total: 40, right: 20, wrong: 4, marks: 27.75, minutes: 35,
      topics: [t('puzzles', 5, 0, 5), t('seating', 4, 1, 0), t('coding', 2, 0, 3), t('critical', 3, 2, 1), t('input-output', 1, 0, 3), t('data-sufficiency', 2, 0, 1), t('blood-relations', 1, 0, 2), t('directions', 0, 1, 1), t('syllogism', 1, 0, 0), t('word-number', 1, 0, 0)],
    },
    {
      sectionId: 'quantitative-aptitude', total: 40, right: 16, wrong: 5, marks: 18.5, minutes: 35,
      topics: [t('data-interpretation', 5, 1, 6), t('caselet', 1, 1, 3), t('number-series', 2, 1, 1), t('quadratic', 4, 0, 0), t('approximation', 3, 0, 0), t('quant-sufficiency', 0, 0, 2), t('percent-profit', 1, 1, 1), t('ratio-average', 0, 0, 2), t('time-work', 0, 1, 1), t('speed-distance', 0, 0, 2), t('mensuration-probability', 0, 0, 1)],
    },
  ],
};

const xat: Result = {
  id: 'sample',
  examId: 'xat',
  pattern: '2027',
  kind: 'mock',
  platform: 'Sample',
  name: 'Sample mock',
  date: '2026-12-12',
  createdAt: 0,
  rank: 1310,
  takers: 9700,
  percentile: 86.5,
  guesses: { total: 8, right: 2 },
  sections: [
    {
      sectionId: 'verbal', total: 26, right: 11, wrong: 5, percentile: 85.2, minutes: 68,
      topics: [t('xat-rc', 6, 3, 6), t('xat-cr', 1, 1, 1), t('xat-poem', 1, 0, 1), t('xat-grammar', 2, 0, 0), t('xat-jumbles', 0, 1, 1), t('xat-vocab', 1, 0, 0), t('xat-visual', 0, 0, 1)],
    },
    {
      sectionId: 'decision', total: 21, right: 9, wrong: 6, percentile: 71.4, minutes: 50,
      topics: [t('xat-dm-business', 3, 2, 1), t('xat-dm-people', 2, 2, 2), t('xat-dm-policy', 3, 1, 2), t('xat-dm-personal', 1, 1, 1)],
    },
    {
      sectionId: 'quant', total: 28, right: 10, wrong: 3, percentile: 88.9, minutes: 52,
      topics: [t('xat-di', 4, 0, 5), t('xat-arithmetic', 3, 1, 0), t('xat-geometry', 0, 1, 4), t('xat-numbers', 1, 0, 3), t('xat-algebra', 1, 1, 1), t('xat-modern', 0, 0, 2), t('xat-sufficiency', 1, 0, 0)],
    },
    {
      sectionId: 'gk', total: 20, right: 8, wrong: 10, minutes: 10,
      topics: [t('xat-gk-business', 2, 2, 0), t('xat-gk-news', 1, 2, 1), t('xat-gk-people', 1, 3, 0), t('xat-gk-static-business', 2, 2, 0), t('xat-gk-static', 2, 1, 1)],
    },
  ],
};

const cat: Result = {
  id: 'sample',
  examId: 'cat',
  pattern: '2026',
  kind: 'mock',
  platform: 'Sample',
  name: 'Sample mock',
  date: '2026-11-15',
  createdAt: 0,
  rank: null,
  takers: null,
  percentile: null,
  guesses: { total: 7, right: 1 },
  sections: [
    {
      sectionId: 'varc', total: 24, right: 13, wrong: 6, marks: 35, minutes: 40,
      topics: [t('cat-rc', 10, 4, 2), t('cat-jumbles', 0, 2, 1), t('cat-cloze', 2, 0, 1), t('cat-summary', 1, 0, 1)],
    },
    {
      sectionId: 'dilr', total: 22, right: 5, wrong: 5, marks: 12, minutes: 40,
      topics: [t('cat-charts', 2, 1, 2), t('cat-missing', 2, 1, 2), t('cat-arrangement', 1, 1, 2), t('cat-games', 0, 1, 3), t('cat-networks', 0, 1, 2), t('cat-venn', 0, 0, 1)],
    },
    {
      sectionId: 'qa', total: 22, right: 8, wrong: 4, marks: 21, minutes: 40,
      topics: [t('cat-percent', 2, 0, 1), t('cat-ratio', 2, 0, 0), t('cat-work', 1, 0, 0), t('cat-speed', 0, 1, 1), t('cat-equations', 1, 1, 1), t('cat-functions', 1, 0, 2), t('cat-progressions', 0, 0, 1), t('cat-geometry', 0, 1, 2), t('cat-numbers', 1, 1, 0), t('cat-modern', 0, 0, 2)],
    },
  ],
};

/** Made-up numbers for the "See a sample" link of each exam. Never saved. */
export const samples: Record<string, Result> = Object.fromEntries([sscCgl, ibpsCsa, xat, cat].map((r) => [r.examId, r]));
