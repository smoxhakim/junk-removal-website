import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * A clearly marked placeholder for copy or a business fact the owner has not
 * supplied (CLAUDE.md "No fake data"): dashed curb border, muted text, a solid
 * surface so it reads the same over the brick texture. data-placeholder lets
 * tests and launch checks find every one.
 */
export function PlaceholderNote({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-placeholder=""
      className={cn(
        'inline-block rounded-sm border-1.5 border-dashed border-border bg-surface px-sm py-xs text-label font-normal text-text-muted',
        className,
      )}
      {...props}
    />
  );
}
