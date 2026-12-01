import { cache } from 'react';
import { getServicePages } from '@/lib/services';
import { SERVICE_PAGES_LIVE, type NavItem } from '@/lib/site';

// Server-only loader for the service links in the header and the footer. The
// static navigation lives in src/lib/site.ts.

/** A service page as a menu link. */
export function toServiceLink(service: { slug: string; name: string }): NavItem {
  return { href: `/services/${service.slug}`, label: service.name };
}

/**
 * Active services as menu links, from the same cached list as the service
 * pages (data cache, hourly, tag "services"); shared by the layout and pages.
 * Empty (the menus are then hidden) when no service is active, and while
 * SERVICE_PAGES_LIVE is false.
 */
export const getActiveServices = cache(async (): Promise<NavItem[]> =>
  SERVICE_PAGES_LIVE ? (await getServicePages()).map(toServiceLink) : [],
);
