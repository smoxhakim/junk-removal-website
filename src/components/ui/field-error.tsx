import * as React from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Red message with an icon that says how to fix the field ("Enter a 5-digit
 * ZIP, like 02139."). Give it an id and point the field's aria-describedby at
 * it. Renders nothing when there is no message.
 */
function FieldError({ className, children, ...props }: React.ComponentProps<'p'>) {
  if (!children) return null;
  return (
    <p className={cn('flex items-start gap-xs text-label text-error', className)} {...props}>
      <CircleAlert aria-hidden="true" className="mt-[2px] size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export { FieldError };
