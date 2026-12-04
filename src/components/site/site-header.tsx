import Link from 'next/link';
import { Container } from '@/components/container';
import { Button } from '@/components/ui/button';
import { NAV_ITEMS, QUOTE_HREF, SERVICES_INDEX_HREF, type BusinessContact, type NavItem } from '@/lib/site';
import { NavLink } from './nav-link';
import { PhoneLink } from './phone-link';
import { ServicesMenu } from './services-menu';
import { Wordmark } from './wordmark';

type SiteHeaderProps = { contact: BusinessContact | null; services: NavItem[] };

/**
 * Below 1024px: wordmark + phone link, and under them one row of plain links
 * (DESIGN.md "Mobile navigation"): Services (to /services), Where we work,
 * Contact. The sticky call bar carries Call now and Free quote.
 * From 1024px: wordmark, nav with the Services menu, phone link and the
 * primary quote button.
 *
 * The rows wrap instead of squeezing: below 1024px the wordmark keeps at least
 * 9rem, and a phone number too long to fit beside it moves to its own line
 * (where it can still wrap at its spaces). Services links appear only while a
 * service has a page.
 */
export function SiteHeader({ contact, services }: SiteHeaderProps) {
  const mobileLinks: NavItem[] = [
    ...(services.length > 0 ? [{ href: SERVICES_INDEX_HREF, label: 'Services' }] : []),
    ...NAV_ITEMS,
  ];
  return (
    <header className="border-b border-hairline bg-surface">
      <Container className="flex flex-wrap items-center gap-x-md gap-y-xs py-sm lg:gap-x-xl">
        <Wordmark withMark name={contact?.name ?? null} className="grow basis-36 lg:grow-0 lg:basis-auto" />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-lg">
            {services.length > 0 && (
              <li>
                <ServicesMenu services={services} />
              </li>
            )}
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-md">
          {contact?.phone ? <PhoneLink phone={contact.phone} /> : null}
          <Button asChild className="hidden lg:inline-flex">
            <Link href={QUOTE_HREF}>Get a free quote</Link>
          </Button>
        </div>
      </Container>
      <nav aria-label="Main" className="border-t border-hairline lg:hidden">
        <Container>
          <ul className="flex flex-wrap gap-x-md">
            {mobileLinks.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </Container>
      </nav>
    </header>
  );
}
