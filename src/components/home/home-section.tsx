import * as React from 'react';
import { Section } from '@/components/section';
import { cn } from '@/lib/utils';

/**
 * A homepage section on the plain granite ground. Section pads 48px (64px from
 * tablet) above and below; two plain sections in a row drop the second one's
 * top padding, so their content sits 48–64px apart (DESIGN.md "Layout")
 * instead of twice that. Next to a band (brick, call to action) the full
 * padding stays.
 */
export function HomeSection({ className, ...props }: React.ComponentProps<'section'>) {
  return <Section className={cn('home-section [.home-section+&]:pt-0', className)} {...props} />;
}
