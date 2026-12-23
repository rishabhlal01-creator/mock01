import { Check, Minus, X } from 'lucide-react';
import { cn } from '../../lib/cn';

/** A single-hue bar for one share (0–1), e.g. accuracy. Grows in on first paint. */
export function Meter({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-sunken shadow-well', className)}
    >
      <div
        className="h-full origin-left animate-grow rounded-full bg-accent-solid"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const OUTCOMES = [
  { key: 'correct', label: 'Correct', fill: 'bg-success', Icon: Check },
  { key: 'wrong', label: 'Wrong', fill: 'bg-danger', Icon: X },
  { key: 'skipped', label: 'Skipped', fill: 'bg-border-strong', Icon: Minus },
] as const;

type Counts = { correct: number; wrong: number; skipped: number };

/**
 * Correct / wrong / skipped as one stacked bar. Segments are separated by a
 * 2 px gap, and the legend pairs each colour with an icon and a word.
 */
export function OutcomeBar({ counts, legend = true }: { counts: Counts; legend?: boolean }) {
  const total = counts.correct + counts.wrong + counts.skipped || 1;
  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex h-3 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={OUTCOMES.map((o) => `${counts[o.key]} ${o.label.toLowerCase()}`).join(', ')}
      >
        {OUTCOMES.filter((o) => counts[o.key] > 0).map((o) => (
          <div
            key={o.key}
            title={`${o.label}: ${counts[o.key]}`}
            className={cn('h-full origin-left animate-grow first:rounded-l-full last:rounded-r-full', o.fill)}
            style={{ width: `${(counts[o.key] / total) * 100}%` }}
          />
        ))}
      </div>
      {legend && (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-muted">
          {OUTCOMES.map(({ key, label, fill, Icon }) => (
            <li key={key} className="flex items-center gap-2">
              <span className={cn('flex size-4 items-center justify-center rounded-full text-on-status', fill)}>
                <Icon size={10} strokeWidth={3.5} aria-hidden />
              </span>
              {label}
              <span className="font-semibold text-text tabular">{counts[key]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
