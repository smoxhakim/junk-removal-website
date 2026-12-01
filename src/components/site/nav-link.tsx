'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';

// clsx, not cn: this is a client component on every page, and cn would ship
// tailwind-merge to the browser just to join a fixed class string. Callers'
// classes must not conflict with these.
const BASE =
  'inline-flex min-h-touch items-center font-semibold text-text no-underline hover:text-primary hover:underline aria-[current=page]:text-primary aria-[current=page]:underline';

type NavLinkProps = {
  href: string;
  className?: string;
  /** Current only on this exact path, not on pages below it ("All services" vs a service page). */
  exact?: boolean;
  children: React.ReactNode;
};

/** Site navigation link; marks the current page with aria-current="page" (rendered into the static HTML). */
export function NavLink({ href, className, exact = false, children }: NavLinkProps) {
  const pathname = usePathname();
  const current = pathname === href || (!exact && (pathname?.startsWith(`${href}/`) ?? false));
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} className={clsx(BASE, className)}>
      {children}
    </Link>
  );
}
