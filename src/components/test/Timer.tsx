import { useEffect, useRef, useState } from 'react';
import { formatClock } from '../../lib/format';
import { cn } from '../../lib/cn';

const WARN_MS = 2 * 60_000;
const ANNOUNCE_AT = [5, 1]; // minutes left that screen readers hear about

/** Section countdown. Turns amber under 2 minutes and blinks in the last minute. */
export function Timer({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const [announcement, setAnnouncement] = useState('');
  const prev = useRef(remainingMs);

  useEffect(() => {
    for (const m of ANNOUNCE_AT) {
      const at = m * 60_000;
      if (prev.current > at && remainingMs <= at) {
        setAnnouncement(`${m} minute${m > 1 ? 's' : ''} left in this section`);
      }
    }
    prev.current = remainingMs;
  }, [remainingMs]);

  const warn = remainingMs <= WARN_MS;
  const critical = remainingMs <= 60_000;
  const fraction = totalMs > 0 ? remainingMs / totalMs : 0;

  return (
    <div
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-full border px-3 text-sm font-semibold tabular',
        'transition-colors duration-(--m-slow) ease-standard',
        warn ? 'border-transparent bg-warning-subtle text-warning' : 'border-border bg-surface text-text',
      )}
    >
      <Ring fraction={fraction} className={cn(critical && 'animate-blink')} />
      <span role="timer" aria-label={`Time left in section: ${formatClock(remainingMs)}`}>
        {formatClock(remainingMs)}
      </span>
      <span className="sr-only" aria-live="assertive">
        {announcement}
      </span>
    </div>
  );
}

const R = 7;
const C = 2 * Math.PI * R;

/** A small ring that empties as the section's time runs down. */
function Ring({ fraction, className }: { fraction: number; className?: string }) {
  return (
    <svg viewBox="0 0 18 18" aria-hidden className={cn('size-4.5 -rotate-90', className)}>
      <circle cx="9" cy="9" r={R} fill="none" strokeWidth="2.5" className="stroke-current opacity-20" />
      <circle
        cx="9"
        cy="9"
        r={R}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - fraction)}
        className="stroke-current transition-[stroke-dashoffset] duration-1000 ease-linear"
      />
    </svg>
  );
}
