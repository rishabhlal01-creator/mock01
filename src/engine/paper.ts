import type { ExamConfig, Paper, Question } from './types';

/** Fisher–Yates shuffle that returns a new array. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function shuffleOptions(q: Question, random: () => number): Question {
  const order = shuffle(
    q.options.map((_, i) => i),
    random,
  );
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

/**
 * Builds the paper for one attempt. Each section takes up to its configured
 * question count; if the bank has fewer, all available questions are used.
 * Sections with no questions are left out.
 */
export function buildPaper(exam: ExamConfig, bank: Question[], random: () => number = Math.random): Paper {
  const questions: Record<string, Question> = {};

  const sections = exam.sections
    .map((section) => {
      let pool = bank.filter((q) => q.section === section.id);
      if (exam.shuffleQuestions) pool = shuffle(pool, random);
      const picked = pool.slice(0, section.questionCount);
      for (const q of picked) {
        questions[q.id] = exam.shuffleOptions ? shuffleOptions(q, random) : q;
      }
      return {
        id: section.id,
        name: section.name,
        durationMs: section.durationMinutes * 60_000,
        questionIds: picked.map((q) => q.id),
      };
    })
    .filter((s) => s.questionIds.length > 0);

  return { examId: exam.id, sections, questions };
}
