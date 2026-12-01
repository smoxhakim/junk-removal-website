import Link from 'next/link';
import { CallButton } from '@/components/site/call-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { QUOTE_HREF, type BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * The hero's quote panel (from 1024px, where DESIGN.md puts the quote form in
 * the first screen). Until Task 8 builds the form it holds a heading, one line
 * and the two ways to ask for a quote; it has no fields and submits nothing.
 *
 * Task 8: replace this component's contents with the form. The hero gives it a
 * fixed 24rem column, so the swap does not move the rest of the hero.
 */
export function QuotePanel({ phone, className }: { phone: BusinessContact['phone']; className?: string }) {
  return (
    <Card floating className={cn('p-lg', className)}>
      <section aria-labelledby="quote-panel-heading">
        <h2 id="quote-panel-heading" className="text-h3">
          Get a free quote
        </h2>
        <p className="mt-sm">
          {phone?.href ? 'Tell us what needs to go, on the contact page or by phone.' : 'Tell us what needs to go on the contact page.'}
        </p>
        <div className="mt-lg grid gap-sm">
          <Button asChild>
            <Link href={QUOTE_HREF}>Get a free quote</Link>
          </Button>
          <CallButton phone={phone} />
        </div>
      </section>
    </Card>
  );
}
