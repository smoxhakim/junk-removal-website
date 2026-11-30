import { Fragment } from 'react';
import type { BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * A phone number that may wrap only at its spaces ("617-555-0142 ext. 12"),
 * never inside a group of digits or at a hyphen. Render it inside one inline
 * element (not directly in a flex container, which would drop the spaces).
 */
export function PhoneText({ display }: { display: string }) {
  const parts = display.split(/\s+/).filter(Boolean);
  return (
    <>
      {parts.map((part, i) => (
        // The space stays outside the nowrap span: it is the only place a line may break.
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className="whitespace-nowrap">{part}</span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * The business phone number in tabular figures: a tel: link when it can be
 * dialled, plain text otherwise. Callers render nothing when there is no phone.
 */
export function PhoneLink({ phone, className }: { phone: NonNullable<BusinessContact['phone']>; className?: string }) {
  const classes = cn('inline-flex min-h-touch items-center font-bold tabular-nums', className);
  if (!phone.href) {
    return (
      <span className={classes}>
        <span>
          <PhoneText display={phone.display} />
        </span>
      </span>
    );
  }
  return (
    <a href={phone.href} className={classes}>
      <span>
        <PhoneText display={phone.display} />
      </span>
    </a>
  );
}
