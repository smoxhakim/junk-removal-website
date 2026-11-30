import * as React from 'react';
import { cn } from '@/lib/utils';

export type CardProps = React.ComponentProps<'div'> & {
  /** Floating panels (quote form) take the one soft shadow. */
  floating?: boolean;
};

/**
 * Card/Panel: white surface, 1px hairline, 10px corners. Depth comes from the
 * granite/white contrast; only floating panels add the shadow. Never nest a
 * Card inside another Card (DESIGN.md "Do's and Don'ts").
 */
function Card({ className, floating = false, ...props }: CardProps) {
  return (
    <div
      className={cn('rounded-lg border border-hairline bg-surface p-lg', floating && 'shadow-float', className)}
      {...props}
    />
  );
}

export { Card };
