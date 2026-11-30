import Link from 'next/link';
import { Container } from '@/components/container';
import { Button } from '@/components/ui/button';
import { NAV_ITEMS, QUOTE_HREF, type BusinessContact, type NavItem } from '@/lib/site';
import { NavLink } from './nav-link';
import { PhoneLink } from './phone-link';
import { ServicesMenu } from './services-menu';
import { Wordmark } from './wordmark';

type SiteHeaderProps = { contact: BusinessContact | null; services: NavItem[] };

/**
 * Below 1024px: wordmark + phone link (the sticky call bar carries Call now and
 * Free quote; nav links live in the footer, as in the approved preview).
 * From 1024px: wordmark, nav, phone link and the primary quote button.
 */
export function SiteHeader({ contact, services }: SiteHeaderProps) {
  return (
    <header className="border-b border-hairline bg-surface">
      <Container className="flex items-center gap-md py-sm lg:gap-xl">
        <Wordmark name={contact?.name ?? null} />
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
        <div className="ml-auto flex shrink-0 items-center gap-md">
          {contact?.phone ? <PhoneLink phone={contact.phone} /> : null}
          <Button asChild className="hidden lg:inline-flex">
            <Link href={QUOTE_HREF}>Get a free quote</Link>
          </Button>
        </div>
      </Container>
    </header>
  );
}
