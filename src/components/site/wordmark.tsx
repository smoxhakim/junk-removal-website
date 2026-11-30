import Link from 'next/link';
import { BUSINESS_NAME_PLACEHOLDER } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * Text-only wordmark (DESIGN.md "Wordmark and name"): lowercase Bricolage 800
 * at width 85, Commonwealth blue, ending in a brick full stop. It renames by
 * changing the BusinessProfile name; with no name it shows the marked
 * placeholder. Long names wrap (at spaces, or anywhere for a single long word) instead of overflowing.
 */
export function Wordmark({ name, className }: { name: string | null; className?: string }) {
  const text = name ?? BUSINESS_NAME_PLACEHOLDER;
  return (
    <Link
      href="/"
      data-placeholder={name ? undefined : ''}
      className={cn(
        'inline-flex min-h-touch min-w-0 items-center font-display text-wordmark lowercase text-primary no-underline lg:text-wordmark-lg',
        className,
      )}
      style={{ fontStretch: '85%' }}
    >
      <span className="[overflow-wrap:anywhere]">
        {text}
        <span aria-hidden="true" className="text-accent">
          .
        </span>
      </span>
    </Link>
  );
}
