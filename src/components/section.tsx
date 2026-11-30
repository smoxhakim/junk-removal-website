import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * A page section with DESIGN.md's rhythm: 48px apart on phones, 64px from
 * tablet up. Height follows the content. For the brick texture, wrap the
 * content in <BrickBackground> (the only way to apply it).
 */
export function Section({ className, ...props }: React.ComponentProps<'section'>) {
  return <section className={cn('py-2xl md:py-3xl', className)} {...props} />;
}
