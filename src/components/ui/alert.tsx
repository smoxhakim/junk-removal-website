import * as React from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// DESIGN.md "Alerts": tinted background + icon + bold title + plain sentence.
// Status is never a coloured side edge; error red always comes with an icon
// and words.
type AlertVariant = 'success' | 'error' | 'warning' | 'info';

const TONE: Record<AlertVariant, { icon: LucideIcon; text: string; bg: string }> = {
  success: { icon: CircleCheck, text: 'text-success', bg: 'bg-success-tint' },
  error: { icon: CircleAlert, text: 'text-error', bg: 'bg-error-tint' },
  warning: { icon: TriangleAlert, text: 'text-warning', bg: 'bg-warning-tint' },
  info: { icon: Info, text: 'text-primary', bg: 'bg-primary-tint' },
};

export type AlertProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  variant: AlertVariant;
  title: React.ReactNode;
};

/**
 * Errors are announced immediately (role="alert"); success, warning and info
 * are polite (role="status"). Pass `role` to override.
 *
 * Screen readers often skip a live region that is inserted together with its
 * text. For a result that appears after an action (e.g. "Quote request
 * received"), keep an empty role="status" container mounted and render the
 * Alert inside it with role="none".
 */
function Alert({ variant, title, children, className, role, ...props }: AlertProps) {
  const { icon: Icon, text, bg } = TONE[variant];
  return (
    <div
      role={role ?? (variant === 'error' ? 'alert' : 'status')}
      className={cn('grid grid-cols-[20px_1fr] gap-x-sm rounded-md p-md text-body text-text', bg, className)}
      {...props}
    >
      <Icon aria-hidden="true" className={cn('mt-[3px] size-5', text)} />
      <div className="min-w-0">
        <p className={cn('font-bold', text)}>{title}</p>
        {children ? <div className="mt-xs">{children}</div> : null}
      </div>
    </div>
  );
}

export { Alert };
