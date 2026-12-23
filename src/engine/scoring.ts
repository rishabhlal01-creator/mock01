import type { MarkingScheme, Session } from './types';

export interface ScoreLine {
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  score: number;
  maxScore: number;
  /** Correct ÷ attempted, 0–1. 0 when nothing was attempted. */
  accuracy: number;
  timeMs: number;
}

export interface SectionScore extends ScoreLine {
  id: string;
  name: string;
}

export interface ScoreReport {
  overall: ScoreLine;
  sections: SectionScore[];
}

function line(
  marking: MarkingScheme,
  items: { selected: number | null; answer: number; timeMs: number }[],
): ScoreLine {
  let correct = 0;
  let wrong = 0;
  let timeMs = 0;
  for (const it of items) {
    timeMs += it.timeMs;
    if (it.selected === null) continue;
    if (it.selected === it.answer) correct++;
    else wrong++;
  }
  const skipped = items.length - correct - wrong;
  const attempted = correct + wrong;
  return {
    correct,
    wrong,
    skipped,
    total: items.length,
    score: correct * marking.correct + wrong * marking.wrong + skipped * marking.unattempted,
    maxScore: items.length * marking.correct,
    accuracy: attempted === 0 ? 0 : correct / attempted,
    timeMs,
  };
}

/**
 * Scores a session. Only saved answers count; answers that are both
 * answered and marked for review are evaluated, as in the real exam.
 */
export function scoreSession(s: Session, marking: MarkingScheme): ScoreReport {
  const all: { selected: number | null; answer: number; timeMs: number }[] = [];
  const sections = s.paper.sections.map((sec) => {
    const items = sec.questionIds.map((qid) => ({
      selected: s.responses[qid].selected,
      answer: s.paper.questions[qid].answer,
      timeMs: s.responses[qid].timeMs,
    }));
    all.push(...items);
    return { id: sec.id, name: sec.name, ...line(marking, items) };
  });
  return { overall: line(marking, all), sections };
}
