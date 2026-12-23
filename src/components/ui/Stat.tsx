import type { ReactNode } from 'react';

/** A labelled figure: label on top, value large, optional note below. */
export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs font-medium text-text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight tabular">{value}</dd>
      {note && <dd className="text-xs text-text-subtle">{note}</dd>}
    </div>
  );
}
