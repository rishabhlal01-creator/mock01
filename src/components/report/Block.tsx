import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

/** One titled part of the report. `note` says how to read it. */
export function Block({ title, note, children, id }: { title: string; note?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <Card id={id} className="flex scroll-mt-24 flex-col gap-6 p-5 sm:p-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-normal">{title}</h2>
        {note && <p className="max-w-2xl text-sm text-text-muted">{note}</p>}
      </div>
      {children}
    </Card>
  );
}
