import * as React from 'react';
import { cn } from '@/lib/utils';

// DESIGN.md "Inputs": white, 1.5px curb border, 4px corners, 48px min height.
// Focus adds the global ink ring and a blue border; an invalid field keeps a
// red border (pair it with <FieldError> via aria-describedby).
export const fieldClasses = (invalid: boolean) =>
  cn(
    'block min-h-touch w-full rounded-sm border-1.5 bg-surface px-3 py-2 text-body text-text placeholder:text-text-muted',
    'disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-2 disabled:text-text-muted',
    invalid ? 'border-error' : 'border-border focus-visible:border-primary',
  );

export const isInvalid = (value: React.AriaAttributes['aria-invalid']) => value === true || value === 'true';

function Input({ className, type = 'text', ...props }: React.ComponentProps<'input'>) {
  return <input type={type} className={cn(fieldClasses(isInvalid(props['aria-invalid'])), className)} {...props} />;
}

export { Input };
