import { useState } from 'react';
import { Check, Minus, X } from 'lucide-react';
import { emptyTopic, type Draft, type Errors, type TopicDraft } from '../../engine/draft';
import type { ExamConfig, SectionResult } from '../../engine/types';
import { cn } from '../../lib/cn';
import { Segmented } from '../ui/Segmented';
import { CellInput } from './Fields';

const COLUMNS = [
  { key: 'right', label: 'Right', Icon: Check, tone: 'text-success' },
  { key: 'wrong', label: 'Wrong', Icon: X, tone: 'text-danger' },
  { key: 'skipped', label: 'Skipped', Icon: Minus, tone: 'text-text-subtle' },
] as const;

const GRID = 'grid grid-cols-[minmax(0,1fr)_repeat(3,calc(var(--spacing)*14))] items-center gap-2';

/** Right, wrong and skipped for each topic, with a running count of what is left to place. */
export function TopicsEditor({
  exam,
  sections,
  draft,
  errors,
  onChange,
}: {
  exam: ExamConfig;
  /** Sections already filled in; topics make sense only for those. */
  sections: SectionResult[];
  draft: Draft;
  errors: Errors;
  onChange: (topicId: string, value: TopicDraft) => void;
}) {
  const [chosen, setChosen] = useState(sections[0].sectionId);
  const current = sections.find((s) => s.sectionId === chosen) ?? sections[0];
  const config = exam.sections.find((s) => s.id === current.sectionId)!;
  const have = { right: current.right, wrong: current.wrong, skipped: current.total - current.right - current.wrong };
  // Shown whichever section is open, so a problem never hides behind another tab.
  const problems = sections.flatMap((x) => (errors[`topics.${x.sectionId}`] ? [{ id: x.sectionId, text: errors[`topics.${x.sectionId}`] }] : []));

  return (
    <div className="flex flex-col gap-5">
      {sections.length > 1 && (
        <Segmented
          label="Section"
          value={config.id}
          onChange={setChosen}
          options={sections.map((s) => ({ value: s.sectionId, label: exam.sections.find((x) => x.id === s.sectionId)!.shortName }))}
        />
      )}
      <div>
        <div className={cn(GRID, 'pb-3 text-xs')}>
          <span className="text-text-muted">Left to place</span>
          {COLUMNS.map(({ key, label, Icon, tone }) => {
            const placed = config.topics.reduce((n, t) => n + (Number(draft.topics[t.id]?.[key]) || 0), 0);
            const left = have[key] - placed;
            return (
              <span key={key} className="flex flex-col items-center gap-0.5 text-center text-text-muted">
                <Icon size={16} strokeWidth={2.5} aria-hidden className={tone} />
                {label}
                <span className={cn('text-sm font-semibold', left < 0 ? 'text-danger' : 'text-text')}>{left}</span>
              </span>
            );
          })}
        </div>
        {problems.map((x) => (
          <p key={x.id} role="alert" className="mb-3 rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger">
            {x.id !== config.id && `${exam.sections.find((y) => y.id === x.id)!.shortName}: `}
            {x.text}.
          </p>
        ))}
        <ul className="divide-y divide-border border-y border-border">
          {config.topics.map((t) => {
            const value = draft.topics[t.id] ?? emptyTopic;
            return (
              <li key={t.id} className={cn(GRID, 'py-2')}>
                <span className="text-sm">{t.name}</span>
                {COLUMNS.map(({ key, label }) => (
                  <CellInput
                    key={key}
                    label={`${t.name}: ${label.toLowerCase()}`}
                    value={value[key]}
                    invalid={Boolean(errors[`topic.${t.id}.${key}`])}
                    onChange={(v) => onChange(t.id, { ...value, [key]: v })}
                  />
                ))}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
