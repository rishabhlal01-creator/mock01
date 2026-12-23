import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "dialog" is centred; "sheet" slides up from the bottom (used on mobile). */
  variant?: 'dialog' | 'sheet';
  className?: string;
  /** Wider dialogs, for forms with lists. */
  wide?: boolean;
}

/**
 * Built on the native <dialog> element, which gives focus trapping,
 * Esc to close and correct screen reader semantics for free.
 */
export function Modal({ open, onClose, title, children, footer, variant = 'dialog', className, wide = false }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal?.();
    if (!open && el.open) el.close?.();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        'glass-float text-text shadow-e3 glass-edge backdrop:bg-scrim',
        variant === 'dialog' &&
          `m-auto max-h-[90dvh] w-[calc(100%-calc(var(--spacing)*8))] rounded-xl ${wide ? 'max-w-2xl' : 'max-w-md'} open:animate-scale-in`,
        variant === 'sheet' &&
          'mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-xl open:animate-sheet-in',
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-4 pt-4 pr-4 pb-2 pl-6">
            <h2 id={titleId} className="text-lg font-normal">
              {title}
            </h2>
            <IconButton label="Close" onClick={onClose}>
              <X size={18} aria-hidden />
            </IconButton>
          </div>
          <div className="overflow-y-auto px-6 pt-2 pb-6">{children}</div>
          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
