import { Check, Flag } from 'lucide-react';
import { cn } from '../lib/cn';
import { Ring } from './ui/Ring';

const CHIPS = ['answered', 'answered', 'marked', 'answered', 'open', 'open'] as const;

/** A small glass still life of the test screen. Purely decorative. */
export function HeroArt() {
  return (
    <div aria-hidden className="relative hidden h-80 w-88 shrink-0 select-none lg:block">
      <div className="absolute top-2 left-0 flex w-64 animate-rise flex-col gap-3 rounded-lg border border-border bg-surface p-5 shadow-e2">
        <span className="h-2 w-40 rounded-full bg-surface-sunken" />
        <span className="mb-2 h-2 w-28 rounded-full bg-surface-sunken" />
        {['A', 'B', 'C'].map((letter) => {
          const picked = letter === 'B';
          return (
            <span
              key={letter}
              className={cn(
                'flex h-11 items-center gap-3 rounded-md border px-3 shadow-e0',
                picked ? 'border-accent bg-accent-subtle' : 'border-border bg-surface',
              )}
            >
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                  picked ? 'bg-accent-solid text-on-accent' : 'border border-border-strong text-text-muted',
                )}
              >
                {picked ? <Check size={13} strokeWidth={3} /> : letter}
              </span>
              <span className={cn('h-2 rounded-full', picked ? 'w-24 bg-accent-solid' : 'w-20 bg-surface-sunken')} />
            </span>
          );
        })}
      </div>
      <div
        className="absolute right-0 bottom-0 flex w-44 animate-rise flex-col items-center gap-4 rounded-lg border border-border glass-float p-5 shadow-e2"
        style={{ animationDelay: '120ms' }}
      >
        <Ring value={0.76} className="size-24">
          <span className="font-display text-xl font-semibold tabular">76%</span>
        </Ring>
        <span className="flex gap-1.5">
          {CHIPS.map((c, i) => (
            <span
              key={i}
              className={cn(
                'flex size-5 items-center justify-center text-on-accent',
                c === 'marked' ? 'rounded-full bg-accent-solid' : 'rounded-xs',
                c === 'answered' && 'bg-accent-solid',
                c === 'open' && 'border border-border-strong',
              )}
            >
              {c === 'answered' && <Check size={11} strokeWidth={3.5} />}
              {c === 'marked' && <Flag size={10} strokeWidth={3} />}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
