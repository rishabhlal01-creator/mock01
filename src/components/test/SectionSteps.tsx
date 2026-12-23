import { Lock } from 'lucide-react';
import type { Session } from '../../engine/types';
import { sectionSummary } from '../../engine/session';
import { cn } from '../../lib/cn';

/** One bar per section: locked sections are full and grey; the active one fills as you answer. */
export function SectionSteps({ session }: { session: Session }) {
  return (
    <ol aria-label="Sections" className="flex gap-2">
      {session.paper.sections.map((sec, i) => {
        const status = session.sections[i].status;
        const active = status === 'active';
        const counts = sectionSummary(session, i);
        const answered = counts.answered + counts['answered-marked'];
        const fill = status === 'locked' ? 1 : active ? answered / sec.questionIds.length : 0;
        return (
          <li
            key={sec.id}
            aria-current={active ? 'step' : undefined}
            className={cn('flex min-w-0 flex-col gap-2', active ? 'flex-[8] md:flex-[2]' : 'flex-1')}
          >
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-sunken shadow-well">
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-(--m-slow) ease-standard',
                  status === 'locked' ? 'bg-border-strong' : 'bg-accent-solid',
                )}
                style={{ width: `${fill * 100}%` }}
              />
            </div>
            <div
              className={cn(
                'flex items-center gap-1.5 text-xs',
                active ? 'font-medium text-text' : 'text-text-subtle',
              )}
            >
              {status === 'locked' ? (
                <Lock size={12} aria-label="Locked" className="shrink-0" />
              ) : (
                <span className="tabular" aria-hidden>
                  {i + 1}
                </span>
              )}
              <span className={cn('truncate', !active && 'hidden md:inline')}>{sec.name}</span>
              {active && (
                <span className="ml-auto shrink-0 text-text-subtle tabular">
                  {answered}/{sec.questionIds.length}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
