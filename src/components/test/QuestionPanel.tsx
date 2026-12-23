import { useEffect, useRef } from 'react';
import { Check, CircleDot, Flag, Sparkles } from 'lucide-react';
import type { Question, Response } from '../../engine/types';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';

const LETTERS = 'ABCDEFGH';

interface Props {
  question: Question;
  number: number;
  total: number;
  response: Response;
  draft: number | null;
  /** Which way the student moved, for the entry animation. */
  direction: 'next' | 'prev';
  onSelect: (option: number) => void;
}

export function QuestionPanel({ question, number, total, response, draft, direction, onSelect }: Props) {
  const unsaved = draft !== response.selected;
  const name = `q-${question.id}`;

  // Focus each new question. Screen readers then read it, and Enter means
  // Save & Next again instead of re-pressing the button that was just used.
  // Next frame, so it wins over a closing dialog handing focus back.
  const article = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!document.querySelector('dialog[open]')) article.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [question.id]);

  return (
    <article
      // Re-keyed per question, so each new question slides gently in.
      key={question.id}
      ref={article}
      tabIndex={-1}
      aria-labelledby={`${name}-label`}
      className={cn('flex flex-col gap-6 outline-none', direction === 'next' ? 'animate-enter-next' : 'animate-enter-prev')}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h2 id={`${name}-label`} className="text-sm font-medium text-text-muted">
          Question <span className="text-text tabular">{number}</span> of <span className="tabular">{total}</span>
        </h2>
        <span className="flex-1" />
        {response.marked && (
          <Badge tone="accent" icon={<Flag size={12} aria-hidden />}>
            Marked for review
          </Badge>
        )}
        {question.source === 'AI-generated' && (
          <Badge icon={<Sparkles size={12} aria-hidden />}>AI-generated</Badge>
        )}
      </header>

      <p className="text-xl leading-relaxed font-normal whitespace-pre-line text-text">{question.question}</p>

      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Choose one answer</legend>
        {question.options.map((opt, i) => {
          const checked = draft === i;
          return (
            <label
              key={i}
              className={cn(
                'group relative flex min-h-touch cursor-pointer items-center gap-4 rounded-md border px-4 py-3',
                'transition-[background-color,border-color,box-shadow,transform] duration-(--m-base) ease-standard',
                checked
                  ? 'border-accent bg-accent-subtle shadow-e0'
                  : 'border-border bg-surface shadow-e0 hover:-translate-y-px hover:border-border-strong',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
              )}
            >
              <input
                type="radio"
                name={name}
                value={i}
                checked={checked}
                onChange={() => onSelect(i)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  'transition-colors duration-(--m-base) ease-standard',
                  checked
                    ? 'bg-accent-solid text-on-accent'
                    : 'border border-border-strong text-text-muted group-hover:text-text',
                )}
              >
                {checked ? <Check key="c" size={16} strokeWidth={3} className="animate-pop" /> : LETTERS[i]}
              </span>
              <span className="flex-1 text-base text-text">{opt}</span>
            </label>
          );
        })}
      </fieldset>

      <p
        aria-live="polite"
        className={cn(
          'flex min-h-5 items-center gap-2 text-sm transition-opacity duration-(--m-base)',
          unsaved ? 'text-warning opacity-100' : 'opacity-0',
        )}
      >
        {unsaved && (
          <>
            <CircleDot size={14} aria-hidden className="shrink-0 animate-blink" />
            Not saved yet. Use Save &amp; Next or Mark for Review to keep this answer.
          </>
        )}
      </p>
    </article>
  );
}
