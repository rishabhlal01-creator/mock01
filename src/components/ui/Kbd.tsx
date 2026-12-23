import type { ReactNode } from 'react';

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 items-center justify-center rounded-xs border border-border bg-surface px-1.5 py-0.5 font-sans text-xs font-medium text-text-muted shadow-e0">
      {children}
    </kbd>
  );
}
