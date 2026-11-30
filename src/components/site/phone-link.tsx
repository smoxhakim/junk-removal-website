import type { BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * The business phone number in tabular figures: a tel: link when it can be
 * dialled, plain text otherwise. Callers render nothing when there is no phone.
 */
export function PhoneLink({ phone, className }: { phone: NonNullable<BusinessContact['phone']>; className?: string }) {
  const classes = cn('inline-flex min-h-touch items-center whitespace-nowrap font-bold tabular-nums', className);
  if (!phone.href) return <span className={classes}>{phone.display}</span>;
  return (
    <a href={phone.href} className={classes}>
      {phone.display}
    </a>
  );
}
