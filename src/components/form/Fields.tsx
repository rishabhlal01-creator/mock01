import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

const inputClass = (invalid: boolean, size = 'h-touch px-3') =>
  cn(
    size,
    'w-full min-w-0 rounded-sm border bg-surface text-base text-text shadow-well placeholder:text-text-subtle',
    'transition-colors duration-(--m-fast) hover:border-border-strong',
    invalid ? 'border-danger' : 'border-border',
  );

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  value: string;
  onChange: (value: string) => void;
};

/** A labelled input with an optional hint, and an error that screen readers hear. */
export function Field({ label, hint, error, className, onChange, ...input }: InputProps & { label: string; hint?: string; error?: string }) {
  const id = useId();
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm text-text-muted">
        {label}
      </label>
      <input
        id={id}
        className={inputClass(Boolean(error))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        {...input}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={cn('text-xs', error ? 'text-danger' : 'text-text-subtle')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** A number typed as text: phones show digits, and nothing is rounded or thrown away while typing. */
export function NumberField(props: Parameters<typeof Field>[0]) {
  return <Field inputMode="decimal" autoComplete="off" onFocus={(e) => e.target.select()} {...props} />;
}

/** A small unlabelled number box for tables. `label` is for screen readers. */
export function CellInput({ label, invalid = false, value, onChange }: { label: string; invalid?: boolean; value: string; onChange: (v: string) => void }) {
  return (
    <input
      aria-label={label}
      aria-invalid={invalid || undefined}
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      value={value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(e.target.value)}
      className={cn(inputClass(invalid, 'h-touch px-1'), 'text-center')}
    />
  );
}

/** A labelled multi-line box, for pasted text. */
export function TextArea({
  label,
  hint,
  error,
  value,
  onChange,
  rows = 5,
  placeholder,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-text-muted">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass(Boolean(error), 'min-h-touch px-3'), 'shrink-0 py-2.5 font-mono text-sm leading-relaxed')}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={cn('text-xs', error ? 'text-danger' : 'text-text-subtle')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** A labelled dropdown. */
export function SelectField({
  label,
  value,
  onChange,
  children,
  className,
  hideLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm text-text-muted'}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass(false), 'pr-8')}>
        {children}
      </select>
    </div>
  );
}
