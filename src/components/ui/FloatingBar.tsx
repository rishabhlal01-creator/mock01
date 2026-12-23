import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/** The glass bar that floats at the top of every screen. */
export function FloatingBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <header className="sticky top-0 z-20 px-3 pt-3 sm:px-4 sm:pt-4">
      <div
        className={cn(
          'mx-auto flex h-16 items-center gap-1 rounded-full border border-border glass-float pr-2.5 shadow-e2 sm:gap-2',
          className,
        )}
      >
        {children}
      </div>
    </header>
  );
}
