import * as React from 'react';
import { cn } from '@/lib/utils';

type SectionProps = React.ComponentProps<'section'> & {
  /**
   * A band with its own background or border (the closing call to action).
   * Bands always keep their full padding.
   */
  band?: boolean;
};

/**
 * A page section with DESIGN.md's rhythm ("Layout": 48–64px between sections):
 * 48px above and below on phones, 64px from tablet up; height follows the
 * content.
 *
 * Plain sections sit on the granite ground. When two plain sections follow
 * each other, the second drops its top padding, so their content sits 48–64px
 * apart instead of twice that. Next to a band or a brick section (which is not
 * a plain Section) the full padding stays. For the brick texture, wrap the
 * content in <BrickBackground> (the only way to apply it).
 */
export function Section({ band = false, className, ...props }: SectionProps) {
  return (
    <section
      className={cn('py-2xl md:py-3xl', !band && 'plain-section [.plain-section+&]:pt-0', className)}
      {...props}
    />
  );
}
