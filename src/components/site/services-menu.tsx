'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import type { NavItem } from '@/lib/site';
import { bindDisclosureDismiss } from './disclosure';
import { NavLink } from './nav-link';

/**
 * "Services" menu: a native <details> disclosure (opens and works without
 * JavaScript). The header lives in the persistent root layout, so with
 * JavaScript it also closes after navigating, when a link in it is clicked,
 * when focus leaves it, on Escape inside it and on a press outside it.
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

  return (
    <details ref={ref} className="group relative">
      <summary className="flex min-h-touch cursor-pointer list-none items-center gap-xs font-semibold text-text hover:text-primary [&::-webkit-details-marker]:hidden">
        Services
        <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
      </summary>
      <ul className="absolute left-0 top-full z-20 mt-xs min-w-56 rounded-lg border border-hairline bg-surface p-sm shadow-float">
        {services.map((service) => (
          <li key={service.href}>
            <NavLink href={service.href} className="w-full px-sm">
              {service.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </details>
  );
}
