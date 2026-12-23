import type { ExamConfig, Question } from './types';

const DIFFICULTIES = ['easy', 'medium', 'hard'];

/**
 * Checks a question bank against an exam config.
 * Returns a list of readable problems; an empty list means the bank is valid.
 */
export function validateQuestions(exam: ExamConfig, questions: unknown[]): string[] {
  const errors: string[] = [];
  const sectionIds = new Set(exam.sections.map((s) => s.id));
  const seen = new Set<string>();

  questions.forEach((raw, i) => {
    const q = raw as Partial<Question>;
    const where = typeof q?.id === 'string' && q.id ? `"${q.id}"` : `question #${i + 1}`;
    const fail = (msg: string) => errors.push(`${where}: ${msg}`);

    if (!q || typeof q !== 'object') return fail('is not an object');
    if (typeof q.id !== 'string' || !q.id.trim()) fail('needs a non-empty "id"');
    else if (seen.has(q.id)) fail('has a duplicate "id"');
    else seen.add(q.id);

    if (typeof q.section !== 'string' || !sectionIds.has(q.section)) {
      fail(`"section" must be one of: ${[...sectionIds].join(', ')}`);
    }
    for (const key of ['topic', 'question', 'explanation', 'source'] as const) {
      if (typeof q[key] !== 'string' || !(q[key] as string).trim()) fail(`needs a non-empty "${key}"`);
    }
    if (!Array.isArray(q.options) || q.options.length < 2) {
      fail('"options" must be a list of at least 2 choices');
    } else {
      if (q.options.some((o) => typeof o !== 'string' || !o.trim())) fail('every option must be non-empty text');
      if (new Set(q.options).size !== q.options.length) fail('options must not repeat');
      if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) >= q.options.length) {
        fail(`"answer" must be an option index from 0 to ${q.options.length - 1}`);
      }
    }
    if (!DIFFICULTIES.includes(q.difficulty as string)) {
      fail(`"difficulty" must be one of: ${DIFFICULTIES.join(', ')}`);
    }
  });

  return errors;
}
