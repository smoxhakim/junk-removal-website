import * as React from 'react';
import { cn } from '@/lib/utils';

// DESIGN.md "label": Source Sans 3, 650, 0.9375rem. Bricolage is never used for labels.
function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return <label className={cn('block text-label text-text', className)} {...props} />;
}

export { Label };
