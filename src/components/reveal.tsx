import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Scroll reveal for sections below the hero: fade in and rise 16px as the
 * block enters the viewport. Pure CSS (.reveal in globals.css, scroll-driven
 * animation inside @supports), so content is visible without JavaScript, in
 * browsers without support, under reduced motion and in print.
 *
 * Never wrap the hero or the LCP element in Reveal.
 */
export function Reveal({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('reveal', className)} {...props} />;
}
