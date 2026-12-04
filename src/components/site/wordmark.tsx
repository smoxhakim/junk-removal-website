import Link from 'next/link';
import { BrandMark } from '@/components/site/brand-mark';
import { BRAND_NAME } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * Text-only wordmark (DESIGN.md "Wordmark and name"): lowercase Bricolage 800
 * at width 85, Commonwealth blue, ending in a brick full stop. It renames by
 * changing the BusinessProfile name; with no name it shows the brand name
 * (BRAND_NAME in src/lib/site.ts). `withMark` puts the jf. mark before it (the
 * header only). Long names wrap (at spaces, or anywhere for a single long word) instead of overflowing.
 */
export function Wordmark({ name, className, withMark = false }: { name: string | null; className?: string; withMark?: boolean }) {
  const text = name ?? BRAND_NAME;
  return (
    <Link
      href="/"
      className={cn(
        'inline-flex min-h-touch min-w-0 items-center gap-sm font-display text-wordmark lowercase text-primary no-underline lg:text-wordmark-lg',
        className,
      )}
      style={{ fontStretch: '85%' }}
    >
      {withMark ? <BrandMark /> : null}
      <span className="[overflow-wrap:anywhere]">
        {text}
        <span aria-hidden="true" className="text-accent">
          .
        </span>
      </span>
    </Link>
  );
}
