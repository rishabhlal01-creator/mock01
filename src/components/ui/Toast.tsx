import { useEffect, type ReactNode } from 'react';

/** A small message that appears at the top of the screen and fades out by itself. */
export function Toast({ message, icon, onDone, ms = 4000 }: { message: string | null; icon?: ReactNode; onDone: () => void; ms?: number }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [message, ms, onDone]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-30 lg:bottom-10 flex justify-center px-4">
      {message && (
        <div
          key={message}
          className="flex animate-scale-in items-center gap-2 rounded-full glass-float border border-border px-4 py-2 text-sm font-medium text-text shadow-e2"
        >
          {icon}
          {message}
        </div>
      )}
    </div>
  );
}
