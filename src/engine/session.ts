import type { Paper, PaletteState, Response, Session } from './types';

export type SessionAction =
  | { type: 'select'; option: number }
  | { type: 'save-next' }
  | { type: 'mark-next' }
  | { type: 'clear' }
  | { type: 'go'; index: number }
  | { type: 'prev' }
  | { type: 'tick'; ms: number; now: number }
  | { type: 'finish-section'; now: number };

export function createSession(paper: Paper, id: string, now: number): Session {
  const responses: Record<string, Response> = {};
  for (const qid of Object.keys(paper.questions)) {
    responses[qid] = { selected: null, marked: false, visited: false, timeMs: 0 };
  }
  const session: Session = {
    id,
    examId: paper.examId,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    status: 'in-progress',
    paper,
    sectionIndex: 0,
    questionIndex: 0,
    draft: null,
    responses,
    sections: paper.sections.map((s, i) => ({
      remainingMs: s.durationMs,
      status: i === 0 ? 'active' : 'upcoming',
    })),
  };
  return enterQuestion(session, 0, 0);
}

export function currentQuestionId(s: Session): string {
  return s.paper.sections[s.sectionIndex].questionIds[s.questionIndex];
}

/** Moves to a question: marks it visited and loads its saved answer as the draft. */
function enterQuestion(s: Session, sectionIndex: number, questionIndex: number): Session {
  const qid = s.paper.sections[sectionIndex].questionIds[questionIndex];
  const r = s.responses[qid];
  return {
    ...s,
    sectionIndex,
    questionIndex,
    draft: r.selected,
    responses: { ...s.responses, [qid]: { ...r, visited: true } },
  };
}

function updateCurrent(s: Session, patch: Partial<Response>): Session {
  const qid = currentQuestionId(s);
  return { ...s, responses: { ...s.responses, [qid]: { ...s.responses[qid], ...patch } } };
}

/** Next question in the section, wrapping to the first like the real exam. */
function nextIndex(s: Session): number {
  const count = s.paper.sections[s.sectionIndex].questionIds.length;
  return (s.questionIndex + 1) % count;
}

/** Locks the current section and opens the next one, or submits after the last. */
export function advanceSection(s: Session, now: number): Session {
  const sections = s.sections.map((p, i) => (i === s.sectionIndex ? { ...p, status: 'locked' as const } : p));
  const next = s.sectionIndex + 1;
  if (next >= s.paper.sections.length) {
    return { ...s, sections, draft: null, status: 'submitted', submittedAt: now };
  }
  sections[next] = { ...sections[next], status: 'active' };
  return enterQuestion({ ...s, sections }, next, 0);
}

/**
 * Spends `ms` of exam time. Time comes off the current section and is added
 * to the current question. If a section runs out, it locks and any leftover
 * time carries into the next section, so long gaps are handled correctly.
 */
export function applyElapsed(s: Session, ms: number, now: number): Session {
  let state = s;
  let left = Math.max(0, ms);
  while (left > 0 && state.status === 'in-progress') {
    const progress = state.sections[state.sectionIndex];
    const spent = Math.min(left, progress.remainingMs);
    left -= spent;
    const qid = currentQuestionId(state);
    state = {
      ...state,
      sections: state.sections.map((p, i) =>
        i === state.sectionIndex ? { ...p, remainingMs: p.remainingMs - spent } : p,
      ),
      responses: {
        ...state.responses,
        [qid]: { ...state.responses[qid], timeMs: state.responses[qid].timeMs + spent },
      },
    };
    if (state.sections[state.sectionIndex].remainingMs <= 0) {
      state = advanceSection(state, now);
    }
  }
  return state;
}

export function sessionReducer(s: Session, action: SessionAction): Session {
  if (s.status !== 'in-progress') return s;
  const count = s.paper.sections[s.sectionIndex].questionIds.length;

  switch (action.type) {
    case 'select': {
      const q = s.paper.questions[currentQuestionId(s)];
      if (action.option < 0 || action.option >= q.options.length) return s;
      return { ...s, draft: action.option };
    }
    case 'save-next':
      // Saving replaces the question's status, so it also removes a review mark.
      return enterQuestion(updateCurrent(s, { selected: s.draft, marked: false }), s.sectionIndex, nextIndex(s));
    case 'mark-next':
      return enterQuestion(updateCurrent(s, { selected: s.draft, marked: true }), s.sectionIndex, nextIndex(s));
    case 'clear':
      return { ...updateCurrent(s, { selected: null }), draft: null };
    case 'go':
      if (action.index < 0 || action.index >= count) return s;
      return enterQuestion(s, s.sectionIndex, action.index);
    case 'prev':
      return s.questionIndex === 0 ? s : enterQuestion(s, s.sectionIndex, s.questionIndex - 1);
    case 'tick':
      return applyElapsed(s, action.ms, action.now);
    case 'finish-section':
      return advanceSection(s, action.now);
  }
}

export function paletteState(r: Response): PaletteState {
  if (!r.visited) return 'not-visited';
  const answered = r.selected !== null;
  if (r.marked) return answered ? 'answered-marked' : 'marked';
  return answered ? 'answered' : 'not-answered';
}

export function sectionSummary(s: Session, sectionIndex: number): Record<PaletteState, number> {
  const counts: Record<PaletteState, number> = {
    'not-visited': 0,
    'not-answered': 0,
    answered: 0,
    marked: 0,
    'answered-marked': 0,
  };
  for (const qid of s.paper.sections[sectionIndex].questionIds) {
    counts[paletteState(s.responses[qid])]++;
  }
  return counts;
}
