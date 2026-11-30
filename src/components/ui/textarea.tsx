import * as React from 'react';
import { cn } from '@/lib/utils';
import { fieldClasses, isInvalid } from './input';

function Textarea({ className, rows = 3, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldClasses(isInvalid(props['aria-invalid'])), 'resize-y', className)}
      {...props}
    />
  );
}

export { Textarea };
