import { getExam } from '../config/exams';
import { buildPaper } from '../engine/paper';
import { createSession } from '../engine/session';
import { validateQuestions } from '../engine/validate';
import { saveAttempt } from '../storage/db';

/** Builds a fresh paper for an exam, saves it as a new attempt and returns its id. */
export async function startAttempt(examId: string): Promise<string> {
  const exam = getExam(examId);
  if (!exam) throw new Error(`Unknown exam: ${examId}`);
  const bank = await exam.loadQuestions();
  const errors = validateQuestions(exam.config, bank);
  if (errors.length) throw new Error(`The question bank has problems:\n${errors.join('\n')}`);
  const paper = buildPaper(exam.config, bank);
  if (paper.sections.length === 0) throw new Error('This exam has no questions yet.');
  const session = createSession(paper, crypto.randomUUID(), Date.now());
  await saveAttempt(session);
  return session.id;
}
