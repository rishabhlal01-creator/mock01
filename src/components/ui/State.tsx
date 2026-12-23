import type { ReactNode } from 'react';
import { Inbox, TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';

interface StateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

function StateBlock({ title, description, action, icon, className, tone }: StateProps & { tone: 'neutral' | 'danger' }) {
  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className={cn('mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center', className)}>
      <div
        className={cn(
          'flex size-14 items-center justify-center rounded-full',
          tone === 'danger' ? 'bg-danger-subtle text-danger' : 'bg-surface-subtle text-text-subtle',
        )}
      >
        {icon}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon = <Inbox size={22} aria-hidden />, ...props }: StateProps) {
  return <StateBlock tone="neutral" icon={icon} {...props} />;
}

export function ErrorState({ icon = <TriangleAlert size={22} aria-hidden />, ...props }: StateProps) {
  return <StateBlock tone="danger" icon={icon} {...props} />;
}
