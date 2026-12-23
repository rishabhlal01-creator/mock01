import { Check, Flag, Minus } from 'lucide-react';
import type { PaletteState, Session } from '../../engine/types';
import { paletteState, sectionSummary } from '../../engine/session';
import { cn } from '../../lib/cn';

export const STATE_LABEL: Record<PaletteState, string> = {
  answered: 'Answered',
  'not-answered': 'Not answered',
  'not-visited': 'Not visited',
  marked: 'Marked for review',
  'answered-marked': 'Answered & marked',
};

const isMarked = (state: PaletteState) => state === 'marked' || state === 'answered-marked';

const FILL: Record<PaletteState, string> = {
  'not-visited': 'border border-border bg-surface text-text-muted',
  'not-answered': 'border border-dashed border-border-strong bg-surface text-text',
  answered: 'bg-accent-solid text-on-accent shadow-glow',
  marked: 'border-2 border-accent bg-surface text-accent',
  'answered-marked': 'bg-accent-solid text-on-accent shadow-glow',
};

/**
 * Shape carries meaning: squares are plain states, circles are marked for
 * review. Chips morph between the two when the state changes.
 */
const shape = (state: PaletteState, square: string) => (isMarked(state) ? 'rounded-full' : square);

function StateIcon({ state, size }: { state: PaletteState; size: number }) {
  if (state === 'answered') return <Check size={size} strokeWidth={3} aria-hidden />;
  if (state === 'not-answered') return <Minus size={size} strokeWidth={3} aria-hidden />;
  if (isMarked(state)) return <Flag size={size} strokeWidth={2.5} aria-hidden />;
  return null;
}

/** The small corner badge that makes each state readable without colour. */
function CornerBadge({ state }: { state: PaletteState }) {
  if (state === 'not-visited') return null;
  return (
    <span
      // Re-keying on state replays the pop each time the state changes.
      key={state}
      className={cn(
        'absolute -top-1 -right-1 flex size-4 animate-pop items-center justify-center rounded-full border border-border bg-solid shadow-e0',
        state === 'not-answered' ? 'text-text-muted' : 'text-accent',
      )}
    >
      <StateIcon state={state} size={10} />
    </span>
  );
}

export function PaletteChip({
  number,
  state,
  current,
  onClick,
}: {
  number: number;
  state: PaletteState;
  current: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? 'step' : undefined}
      aria-label={`Question ${number}, ${STATE_LABEL[state].toLowerCase()}${current ? ', current' : ''}`}
      className={cn(
        'relative flex size-touch items-center justify-center text-sm font-semibold tabular',
        'transition-[transform,background-color,border-color,border-radius] duration-(--m-base) ease-standard',
        'hover:-translate-y-0.5 active:scale-(--m-press-scale)',
        FILL[state],
        shape(state, 'rounded-sm'),
        current && 'outline-2 outline-offset-2 outline-text',
      )}
    >
      {number}
      <CornerBadge state={state} />
    </button>
  );
}

const LEGEND_ORDER: PaletteState[] = ['answered', 'not-answered', 'not-visited', 'marked', 'answered-marked'];

function LegendSwatch({ state }: { state: PaletteState }) {
  return (
    <span className={cn('relative flex size-6 shrink-0 items-center justify-center', FILL[state], shape(state, 'rounded-xs'))}>
      <StateIcon state={state} size={12} />
    </span>
  );
}

/** Explains each palette state. With `counts`, also shows how many questions are in each. */
export function PaletteLegend({ counts }: { counts?: Record<PaletteState, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs text-text-muted">
      {LEGEND_ORDER.map((st) => (
        <li key={st} className={cn('flex items-center gap-2', st === 'answered-marked' && 'col-span-2')}>
          <LegendSwatch state={st} />
          <span className="flex-1">{STATE_LABEL[st]}</span>
          {counts && <span className="font-semibold text-text tabular">{counts[st]}</span>}
        </li>
      ))}
    </ul>
  );
}

export function Palette({ session, onGo }: { session: Session; onGo: (index: number) => void }) {
  const section = session.paper.sections[session.sectionIndex];
  const counts = sectionSummary(session, session.sectionIndex);
  return (
    <nav aria-label="Question palette" className="flex flex-col gap-6">
      <ol className="grid grid-cols-5 justify-items-center gap-3">
        {section.questionIds.map((qid, i) => (
          <li key={qid}>
            <PaletteChip
              number={i + 1}
              state={paletteState(session.responses[qid])}
              current={i === session.questionIndex}
              onClick={() => onGo(i)}
            />
          </li>
        ))}
      </ol>
      <PaletteLegend counts={counts} />
    </nav>
  );
}
