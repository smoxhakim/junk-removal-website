/* eslint-disable @next/next/no-img-element -- a 2 KB static SVG: next/image adds nothing */

/**
 * The jf. companion mark (DESIGN.md "Brand"), from public/brand. Two files, one
 * per colour scheme: the picture swaps with the visitor's OS setting, like the
 * colour tokens. Decorative: the wordmark beside it carries the name.
 */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <picture className={className}>
      <source media="(prefers-color-scheme: dark)" srcSet="/brand/mark-dark.svg" />
      <img src="/brand/mark-light.svg" alt="" width={size} height={size} className="shrink-0" />
    </picture>
  );
}
