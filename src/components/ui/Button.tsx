import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary: 'bg-accent-solid text-on-accent hover:bg-accent-solid-hover shadow-glow',
  secondary: 'bg-surface text-text border border-border hover:border-border-strong shadow-e0',
  ghost: 'text-text-muted hover:bg-surface-subtle hover:text-text',
  danger: 'bg-danger-subtle text-danger hover:bg-danger hover:text-on-status',
};

/** Button styling, also used for links that look like buttons. */
export function buttonClass(variant: Variant = 'secondary', className?: string) {
  return cn(
    'inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-full px-5 text-sm font-medium whitespace-nowrap',
    'transition-[background-color,border-color,color,transform] duration-(--m-fast) ease-standard select-none active:scale-(--m-press-scale)',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  /** Optional shortcut hint shown on wide screens, e.g. "Enter". */
  shortcut?: string;
}

export function Button({ variant = 'secondary', icon, shortcut, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...rest}>
      {icon}
      {children}
      {shortcut && (
        <kbd className="hidden rounded-xs px-1 font-sans text-xs opacity-80 xl:inline" aria-hidden>
          {shortcut}
        </kbd>
      )}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: Variant;
  children: ReactNode;
}

/** Square 44 px button with an icon only. `label` is read by screen readers and shown as a tooltip. */
export function IconButton({ label, variant = 'ghost', className, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-touch shrink-0 items-center justify-center rounded-full',
        'transition-[background-color,border-color,color,transform] duration-(--m-fast) ease-standard active:scale-(--m-press-scale)',
        'disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
