import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { QUOTE_HREF, type BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * Sticky mobile call bar (DESIGN.md "Call bar"): Call now + Free quote, two
 * equal 48px buttons, always visible, not animated, hidden from 1024px.
 *
 * It is the last element of <body> with `position: sticky; bottom: 0`, so it
 * sticks to the bottom of the screen while scrolling and, at the end of the
 * page, sits below the footer instead of covering its last lines.
 * Without a dialable phone number only Free quote is shown.
 */
export function CallBar({ contact, className }: { contact: BusinessContact | null; className?: string }) {
  const phone = contact?.phone ?? null;
  const callHref = phone?.href ?? null;
  return (
    <nav
      aria-label="Call or get a quote"
      data-track-location="call_bar"
      className={cn(
        'sticky bottom-0 z-30 border-t border-hairline bg-surface px-4 py-3 shadow-float-up xs:px-5 lg:hidden',
        className,
      )}
    >
      <div className={cn('grid gap-sm', callHref ? 'grid-cols-2' : 'grid-cols-1')}>
        {callHref && phone ? (
          <Button asChild>
            <a href={callHref} aria-label={`Call now, ${phone.display}`}>
              Call now
            </a>
          </Button>
        ) : null}
        <Button asChild variant={callHref ? 'secondary' : 'primary'}>
          <Link href={QUOTE_HREF}>Free quote</Link>
        </Button>
      </div>
    </nav>
  );
}
