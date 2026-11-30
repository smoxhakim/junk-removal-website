import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// Tags and status badges: 4px corners, tinted background plus a word (status
// is never shown by colour alone). `outline` is the town chip; `placeholder`
// marks a fact the owner has not supplied yet (dashed curb border).
const badgeVariants = cva('inline-flex items-center rounded-sm px-sm py-xs text-label text-text', {
  variants: {
    variant: {
      neutral: 'bg-surface-2',
      info: 'bg-primary-tint',
      success: 'bg-success-tint',
      warning: 'bg-warning-tint',
      error: 'bg-error-tint',
      outline: 'border border-hairline bg-surface',
      placeholder: 'border-1.5 border-dashed border-border bg-surface font-normal text-text-muted',
    },
  },
  defaultVariants: { variant: 'neutral' },
});

export type BadgeProps = React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>;

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
