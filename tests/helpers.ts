import type { ExamConfig, Question } from '../src/engine/types';

export const testExam: ExamConfig = {
  id: 'test-exam',
  name: 'Test exam',
  description: '',
  sections: [
    { id: 'a', name: 'Section A', shortName: 'A', icon: 'general', questionCount: 25, durationMinutes: 15 },
    { id: 'b', name: 'Section B', shortName: 'B', icon: 'general', questionCount: 25, durationMinutes: 15 },
    { id: 'c', name: 'Section C', shortName: 'C', icon: 'general', questionCount: 25, durationMinutes: 15 },
  ],
  marking: { correct: 2, wrong: -0.5, unattempted: 0 },
  shuffleQuestions: false,
  shuffleOptions: false,
};

/** Makes `perSection` questions in each section; every answer is option 0. */
export function makeBank(perSection: number, exam = testExam): Question[] {
  return exam.sections.flatMap((s) =>
    Array.from({ length: perSection }, (_, i) => ({
      id: `${s.id}-${i + 1}`,
      section: s.id,
      topic: `Topic ${i % 2}`,
      question: `Question ${i + 1}`,
      options: ['right', 'wrong 1', 'wrong 2', 'wrong 3'],
      answer: 0,
      explanation: 'Because.',
      difficulty: 'easy' as const,
      source: 'test',
    })),
  );
}

export const MIN = 60_000;
