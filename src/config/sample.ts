import type { Result } from '../engine/types';

const t = (topicId: string, right: number, wrong: number, skipped: number) => ({ topicId, right, wrong, skipped });

/** Made-up numbers for the "See a sample report" link. Never saved. */
export const sampleResult: Result = {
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
