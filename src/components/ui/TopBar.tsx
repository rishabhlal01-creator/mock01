import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/** Header row of separate glass controls. A soft veil appears behind it once the page scrolls. */
export function TopBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <header className="sticky top-0 z-20">
      <div aria-hidden className="absolute inset-x-0 top-0 h-24 veil" />
      <div className={cn('relative mx-auto flex h-20 items-center gap-2 px-4 lg:px-8', className)}>{children}</div>
    </header>
  );
}
