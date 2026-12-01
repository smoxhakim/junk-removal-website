import { Container } from '@/components/container';
import { NAV_ITEMS, SERVICES_INDEX_HREF, type BusinessContact, type NavItem } from '@/lib/site';
import { NavLink } from './nav-link';
import { PhoneLink } from './phone-link';
import { Wordmark } from './wordmark';

type SiteFooterProps = { contact: BusinessContact | null; services: NavItem[] };

/**
 * Name, address, phone, email, hours and two labelled groups of links
 * (Services; Find us). Each block appears only when its data exists; the
 * Services group only while a service has a page.
 */
export function SiteFooter({ contact, services }: SiteFooterProps) {
  return (
    <footer className="border-t border-hairline bg-surface">
      <Container className="grid gap-xl py-2xl md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark name={contact?.name ?? null} />
          {contact?.address ? (
            <address className="mt-sm not-italic">
              {contact.address.street}
              <br />
              <span className="tabular-nums">{contact.address.locality}</span>
            </address>
          ) : null}
          {contact?.phone || contact?.email ? (
            <ul className="mt-sm">
              {contact.phone ? (
                <li>
                  <PhoneLink phone={contact.phone} />
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  <a href={`mailto:${contact.email}`} className="inline-flex min-h-touch items-center break-all">
                    {contact.email}
                  </a>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>

        {contact?.hours ? (
          <div>
            <h2 className="text-h3">Hours</h2>
            <dl className="mt-sm grid grid-cols-[auto_1fr] gap-x-md gap-y-xs tabular-nums">
              {contact.hours.map((group) => (
                <div key={group.days} className="contents">
                  <dt className="font-semibold">{group.days}</dt>
                  <dd>{group.hours}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {services.length > 0 ? (
          <nav aria-labelledby="footer-services-heading">
            <h2 id="footer-services-heading" className="text-h3">
              Services
            </h2>
            <ul className="mt-xs">
              {services.map((item) => (
                <li key={item.href}>
                  <NavLink href={item.href}>{item.label}</NavLink>
                </li>
              ))}
              <li>
                <NavLink href={SERVICES_INDEX_HREF} exact>
                  All services
                </NavLink>
              </li>
            </ul>
          </nav>
        ) : null}

        <nav aria-labelledby="footer-links-heading">
          <h2 id="footer-links-heading" className="text-h3">
            Find us
          </h2>
          <ul className="mt-xs">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
