import * as React from 'react';
import { cn } from '@/lib/utils';

/** One left-aligned column: 16px side padding, 20px from 390px up, max 1160px (DESIGN.md "Layout"). */
export function Container({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-content px-4 xs:px-5', className)} {...props} />;
}
