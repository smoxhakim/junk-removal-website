'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { SERVICES_INDEX_HREF, type NavItem } from '@/lib/site';
import { bindDisclosureDismiss } from './disclosure';
import { NavLink } from './nav-link';

/**
 * "Services" menu (from 1024px): every service page, then "All services"
 * (/services). A native <details> disclosure: it opens with Enter or Space on
 * its summary and works without JavaScript. The header lives in the persistent
 * root layout, so with JavaScript it also closes after navigating, when a link
 * in it is clicked, when focus leaves it, on Escape inside it and on a press
 * outside it.
 *
 * On /services and every service page the summary shows the current-section
 * state (aria-current="true", blue and underlined like a current nav link).
 * The list is as wide as its longest name, up to 20rem; a longer name wraps,
 * with padding so it never runs into the next item.
 */
export function ServicesMenu({ services }: { services: NavItem[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const lastPathname = useRef(pathname);

  // Close after a navigation, but not on first hydration: a visitor may have
  // opened the native menu before JavaScript loaded.
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => (ref.current ? bindDisclosureDismiss(ref.current, document) : undefined), []);

  const inSection = pathname === SERVICES_INDEX_HREF || (pathname?.startsWith(`${SERVICES_INDEX_HREF}/`) ?? false);

  return (
    <details ref={ref} className="group relative">
      <summary
        aria-current={inSection ? 'true' : undefined}
        className="flex min-h-touch cursor-pointer list-none items-center gap-xs font-semibold text-text underline-offset-3 hover:text-primary aria-[current=true]:text-primary aria-[current=true]:underline [&::-webkit-details-marker]:hidden"
      >
        Services
        <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
      </summary>
      <ul className="absolute left-0 top-full z-20 mt-xs w-max min-w-56 max-w-80 rounded-lg border border-hairline bg-surface p-sm shadow-float">
        {services.map((service) => (
          <li key={service.href}>
            <NavLink href={service.href} className="w-full px-sm py-xs">
              {service.label}
            </NavLink>
          </li>
        ))}
        <li className="mt-xs border-t border-hairline pt-xs">
          <NavLink href={SERVICES_INDEX_HREF} exact className="w-full px-sm py-xs">
            All services
          </NavLink>
        </li>
      </ul>
    </details>
  );
}
