import { useId } from 'react';
import { cn } from '../../lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** A row of mutually exclusive choices, built on native radios for keyboard support. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-1 overflow-x-auto rounded-lg bg-surface-subtle p-1">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                'relative flex min-h-touch min-w-touch shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium whitespace-nowrap',
                'transition-[background-color,color,box-shadow] duration-(--m-base) ease-standard',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-focus',
                active ? 'bg-surface text-text shadow-e1 dark:bg-surface-sunken' : 'text-text-muted hover:text-text',
              )}
            >
              <input type="radio" name={name} className="sr-only" checked={active} onChange={() => onChange(o.value)} />
              {o.label}
              {o.count !== undefined && (
                <span className={cn('rounded-full px-1.5 text-xs tabular', active ? 'bg-accent-subtle text-accent' : 'bg-surface-sunken text-text-muted')}>
                  {o.count}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
