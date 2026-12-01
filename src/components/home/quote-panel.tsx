import { QuoteForm, type QuoteFormService } from '@/components/quote/quote-form';
import { Card } from '@/components/ui/card';
import type { BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';

type QuotePanelProps = {
  phone: BusinessContact['phone'];
  /** Active services with a page, for the form's service list. */
  services: readonly QuoteFormService[];
  /** A service page preselects its own service. */
  defaultService?: string;
  className?: string;
};

/**
 * The quote form panel (DESIGN.md "Layout"): in the homepage and service-page
 * heroes from 1024px (a fixed 24rem column on the right, in the first screen)
 * and on the contact page. A floating panel: solid white over the brick
 * texture, with the one soft shadow.
 */
export function QuotePanel({ phone, services, defaultService, className }: QuotePanelProps) {
  return (
    <Card floating className={cn('p-lg', className)}>
      <section aria-labelledby="quote-panel-heading">
        <h2 id="quote-panel-heading" className="text-h3">
          Get a free quote
        </h2>
        <p className="mt-sm">Tell us what needs to go. Fields not marked optional are required.</p>
        <QuoteForm services={services} defaultService={defaultService} phone={phone} labelledBy="quote-panel-heading" />
      </section>
    </Card>
  );
}
