import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

/** A pane of glass: translucent, softly rounded, with a lit edge. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('relative rounded-lg bg-surface shadow-e1 glass-edge', className)} {...rest} />;
}
