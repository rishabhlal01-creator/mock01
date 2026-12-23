import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

const R = 44;
const C = 2 * Math.PI * R;

/** A round gauge for one share (0–1), with content in the middle. Decorative: label it in text. */
export function Ring({ value, children, className }: { value: number; children?: ReactNode; className?: string }) {
  const share = Math.max(0, Math.min(1, value));
  return (
    <div className={cn('relative shrink-0 rounded-full shadow-well', className)}>
      <svg viewBox="0 0 100 100" aria-hidden className="size-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" className="stroke-surface-sunken" />
        {share > 0 && (
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - share)}
            className="stroke-accent-solid"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
