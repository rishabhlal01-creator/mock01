import type { ExamConfig } from '../../engine/types';

/**
 * Pattern, topics and preparation tips.
 *
 * `perPaper` is a rough estimate of how often a topic comes up, adding up to
 * the section's question count. SSC doesn't publish these numbers and papers
 * vary, so the app always labels them as estimates.
 */
export const sscCglTier1: ExamConfig = {
  id: 'ssc-cgl-tier1',
  name: 'SSC CGL Tier 1',
  marking: { correct: 2, wrong: -0.5 },
  sections: [
    {
      id: 'reasoning',
      name: 'General Intelligence & Reasoning',
      shortName: 'Reasoning',
      icon: 'reasoning',
      questionCount: 25,
      durationMinutes: 15,
      topics: [
        { id: 'analogy', name: 'Analogy', perPaper: 3, tip: 'List the common links (squares, cubes, n² ± 1, letter gaps) and test each pair against them.' },
        { id: 'odd-one-out', name: 'Odd one out', perPaper: 2, tip: 'Find the rule that fits three options before you look for the odd one.' },
        { id: 'series', name: 'Number and letter series', perPaper: 3, tip: 'Check differences first, then ratios, then two mixed series. Do 10 a day against the clock.' },
        { id: 'coding', name: 'Coding-decoding', perPaper: 3, tip: 'Learn letter positions (A=1 to Z=26) and opposite pairs (A–Z, B–Y) until they are instant.' },
        { id: 'blood-relations', name: 'Blood relations', perPaper: 1, tip: 'Draw a small family tree every time, with + for male and − for female.' },
        { id: 'directions', name: 'Directions and distance', perPaper: 1, tip: 'Sketch the path with north at the top, then use Pythagoras for the distance.' },
        { id: 'syllogism', name: 'Syllogism', perPaper: 2, tip: 'Use Venn diagrams, and look for the one case that breaks the conclusion.' },
        { id: 'math-operations', name: 'Mathematical operations', perPaper: 2, tip: 'Rewrite the whole expression with the new signs first, then apply BODMAS.' },
        { id: 'word-order', name: 'Dictionary order and word formation', perPaper: 1, tip: 'Compare one letter at a time. These are quick marks, so never skip them.' },
        { id: 'ranking', name: 'Order, ranking and seating', perPaper: 1, tip: 'Fix the most certain person first and build around them.' },
        { id: 'venn', name: 'Venn diagrams', perPaper: 1, tip: 'Test each pair of words: all, some or none?' },
        { id: 'dice', name: 'Dice and cubes', perPaper: 1, tip: 'Learn the opposite-face rules for open and closed dice.' },
        { id: 'non-verbal', name: 'Figures: folding, mirror, embedded', perPaper: 4, tip: 'Follow one corner or one line through each step, and rule out options as you go.' },
      ],
    },
    {
      id: 'general-awareness',
      name: 'General Awareness',
      shortName: 'Awareness',
      icon: 'awareness',
      questionCount: 25,
      durationMinutes: 15,
      topics: [
        { id: 'history', name: 'History', perPaper: 4, tip: 'Make one timeline: ancient, medieval, then 1857 to 1947. Revise it weekly.' },
        { id: 'geography', name: 'Geography', perPaper: 3, tip: 'Study with a map. Mark rivers, passes, soils and parks yourself.' },
        { id: 'polity', name: 'Polity', perPaper: 3, tip: 'Make one-page tables of key Articles, Schedules and amendments.' },
        { id: 'economy', name: 'Economy', perPaper: 2, tip: 'Learn basic terms, budget words, and what RBI and SEBI do.' },
        { id: 'physics', name: 'Physics', perPaper: 1, tip: 'Revise units, laws and everyday uses from school-level books.' },
        { id: 'chemistry', name: 'Chemistry', perPaper: 2, tip: 'Focus on common compounds, acids and bases, and the periodic table.' },
        { id: 'biology', name: 'Biology', perPaper: 3, tip: 'Learn vitamins, diseases and body systems as tables.' },
        { id: 'static-gk', name: 'Static GK: culture, sports, awards', perPaper: 4, tip: 'Learn dances, festivals, trophies and firsts in small daily lists, and test yourself.' },
        { id: 'current-affairs', name: 'Current affairs', perPaper: 3, tip: 'Read 15 minutes a day and revise a monthly summary twice.' },
      ],
    },
    {
      id: 'quantitative-aptitude',
      name: 'Quantitative Aptitude',
      shortName: 'Quant',
      icon: 'maths',
      questionCount: 25,
      durationMinutes: 15,
      topics: [
        { id: 'number-system', name: 'Number system', perPaper: 2, tip: 'Learn divisibility rules, remainders, HCF and LCM first.' },
        { id: 'simplification', name: 'Simplification', perPaper: 1, tip: 'Know squares to 30 and cubes to 15, and approximate where the options allow.' },
        { id: 'percentage', name: 'Percentage', perPaper: 1, tip: 'Memorise fractions as percentages (1/8 = 12.5%). Many other topics depend on this one.' },
        { id: 'profit-loss', name: 'Profit, loss and discount', perPaper: 2, tip: 'Work from cost price = 100, and practise marked price with two discounts.' },
        { id: 'ratio', name: 'Ratio, mixture and partnership', perPaper: 2, tip: 'Learn the alligation cross and use it for mixtures, prices and averages.' },
        { id: 'average', name: 'Average and ages', perPaper: 1, tip: 'Use the change from an assumed average instead of adding everything.' },
        { id: 'interest', name: 'Simple and compound interest', perPaper: 1, tip: 'Learn the 2- and 3-year shortcuts and the CI − SI difference.' },
        { id: 'time-work', name: 'Time and work, pipes', perPaper: 2, tip: 'Take total work as the LCM of the days, then use units per day.' },
        { id: 'speed-distance', name: 'Speed, time and distance', perPaper: 2, tip: 'Convert km/h to m/s without thinking. Practise trains, boats and relative speed.' },
        { id: 'algebra', name: 'Algebra', perPaper: 2, tip: 'Drill the main identities and x + 1/x types, and try putting in simple values.' },
        { id: 'geometry', name: 'Geometry', perPaper: 3, tip: 'Draw every figure. Learn triangle centres, similarity and circle theorems.' },
        { id: 'mensuration', name: 'Mensuration', perPaper: 2, tip: 'Keep one formula sheet for 2D and 3D shapes and write it out from memory.' },
        { id: 'trigonometry', name: 'Trigonometry and heights', perPaper: 2, tip: 'Know the value table and basic identities. Test options with 45° or 30°.' },
        { id: 'data-interpretation', name: 'Data interpretation', perPaper: 2, tip: 'Read the question before the chart, and estimate before you calculate.' },
      ],
    },
    {
      id: 'english',
      name: 'English Comprehension',
      shortName: 'English',
      icon: 'language',
      questionCount: 25,
      durationMinutes: 15,
      topics: [
        { id: 'error-spotting', name: 'Error spotting', perPaper: 2, tip: 'Check in order: subject and verb, tense, preposition, article.' },
        { id: 'sentence-improvement', name: 'Sentence improvement', perPaper: 2, tip: 'Say your own version first, then look for it in the options.' },
        { id: 'fill-blanks', name: 'Fill in the blanks', perPaper: 2, tip: 'Learn words in pairs that go together, not alone.' },
        { id: 'synonyms', name: 'Synonyms', perPaper: 2, tip: 'Learn 10 words a day from past papers, because many repeat.' },
        { id: 'antonyms', name: 'Antonyms', perPaper: 2, tip: 'Watch for a synonym placed in the options as a trap.' },
        { id: 'idioms', name: 'Idioms and phrases', perPaper: 2, tip: 'Revise a list from past papers three times: after a day, a week and a month.' },
        { id: 'one-word', name: 'One-word substitution', perPaper: 2, tip: 'Group words by theme and root, such as -phobia, -logy and -cide.' },
        { id: 'spelling', name: 'Spelling', perPaper: 2, tip: 'Keep a list of the words you get wrong and write them out.' },
        { id: 'voice', name: 'Active and passive voice', perPaper: 1, tip: 'Keep the tense the same and change only the form of the verb.' },
        { id: 'narration', name: 'Direct and indirect speech', perPaper: 1, tip: 'Learn the changes in tense, pronoun and time words as one table.' },
        { id: 'para-jumbles', name: 'Sentence rearrangement', perPaper: 2, tip: 'Find the opening sentence, then a pair that must sit together.' },
        { id: 'cloze', name: 'Cloze test', perPaper: 5, tip: 'Read the whole passage once before you fill anything.' },
      ],
    },
  ],
};
