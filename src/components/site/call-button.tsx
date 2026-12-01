import { Button } from '@/components/ui/button';
import type { BusinessContact } from '@/lib/site';
import { PhoneText } from './phone-link';

type CallButtonProps = {
  phone: BusinessContact['phone'];
  variant?: 'primary' | 'secondary';
  className?: string;
};

/**
 * "Call 617-…" (DESIGN.md "Components"): a tel: button with the number in
 * tabular figures. Renders nothing without a dialable phone number.
 */
export function CallButton({ phone, variant = 'secondary', className }: CallButtonProps) {
  if (!phone?.href) return null;
  return (
    <Button asChild variant={variant} className={className}>
      <a href={phone.href}>
        <span className="tabular-nums">
          Call <PhoneText display={phone.display} />
        </span>
      </a>
    </Button>
  );
}
