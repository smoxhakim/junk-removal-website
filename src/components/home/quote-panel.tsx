import Link from 'next/link';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QUOTE_HREF, type BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';
import { PlaceholderNote } from './placeholder-note';

/** Marks the contact page's panel until the form exists (Task 8). */
export const QUOTE_FORM_PLACEHOLDER_TEXT = 'Placeholder: the online quote form is coming.';

type QuotePanelProps = {
  phone: BusinessContact['phone'];
  className?: string;
  /**
   * On the contact page itself, where the form belongs: no link back to the
   * page, and a marked placeholder where the form goes.
   */
  onContactPage?: boolean;
};

/**
 * The quote panel: the hero's (from 1024px, where DESIGN.md puts the quote form
 * in the first screen) and the contact page's. Until Task 8 builds the form it
 * holds a heading, one line and the ways to ask for a quote; it has no fields
 * and submits nothing.
 *
 * Task 8: replace this component's contents with the form. The hero and the
 * contact page both give it a fixed 24rem column (and the contact page the
 * same grid cell on every screen), so the swap does not move the rest of
 * either page.
 */
export function QuotePanel({ phone, className, onContactPage = false }: QuotePanelProps) {
  const canCall = Boolean(phone?.href);
  return (
    <Card floating className={cn('p-lg', className)}>
      <section aria-labelledby="quote-panel-heading">
        <h2 id="quote-panel-heading" className="text-h3">
          Get a free quote
        </h2>
        {onContactPage ? (
          <>
            {canCall ? <p className="mt-sm">Call us and tell us what needs to go.</p> : null}
            <div className="mt-lg grid gap-sm">
              <CallButton phone={phone} variant="primary" />
              <div>
                <PlaceholderNote>{QUOTE_FORM_PLACEHOLDER_TEXT}</PlaceholderNote>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="mt-sm">
              {canCall ? 'Tell us what needs to go, on the contact page or by phone.' : 'Tell us what needs to go on the contact page.'}
            </p>
            <div className="mt-lg grid gap-sm">
              <Button asChild>
                <Link href={QUOTE_HREF}>Get a free quote</Link>
              </Button>
              <CallButton phone={phone} />
            </div>
          </>
        )}
      </section>
    </Card>
  );
}
