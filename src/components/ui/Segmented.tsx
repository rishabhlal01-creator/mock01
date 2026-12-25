import { useId, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * A row of mutually exclusive choices, built on native radios for keyboard
 * support. A glass thumb slides and stretches to the chosen one.
 */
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
  const row = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const place = () => {
      const active = el.querySelector<HTMLElement>('label:has(:checked)');
      if (active) setThumb({ x: active.offsetLeft, width: active.offsetWidth });
    };
    place();
    // On a narrow screen the row scrolls, so bring the chosen one into sight.
    const active = el.querySelector<HTMLElement>('label:has(:checked)');
    if (active) el.scrollLeft = active.offsetLeft + active.offsetWidth / 2 - el.clientWidth / 2;
    // Labels change size when the font loads, counts change or the screen resizes.
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(place);
    for (const l of el.querySelectorAll('label')) ro.observe(l);
    return () => ro.disconnect();
  }, [value, options.length]);

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div ref={row} className="relative flex gap-1 overflow-x-auto rounded-full bg-surface-subtle p-1 shadow-well [scrollbar-width:none]">
        {thumb && (
          <span
            aria-hidden
            className="absolute inset-y-1 left-0 rounded-full bg-secondary shadow-e0 glass-edge transition-[transform,width] duration-(--m-slow) ease-standard"
            style={{ transform: `translateX(${thumb.x}px)`, width: thumb.width }}
          />
        )}
        {options.map((o) => {
          const active = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                'relative flex min-h-touch min-w-touch shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap',
                'transition-colors duration-(--m-base) ease-standard',
                'has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus',
                active ? 'text-text' : 'text-text-muted hover:text-text',
              )}
            >
              <input type="radio" name={name} className="sr-only" checked={active} onChange={() => onChange(o.value)} />
              {o.label}
              {o.count !== undefined && (
                <span className={cn('rounded-full px-1.5 text-xs', active && 'bg-accent-subtle text-accent')}>{o.count}</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
