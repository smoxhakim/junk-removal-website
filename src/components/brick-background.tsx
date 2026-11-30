import * as React from 'react';
import { cn } from '@/lib/utils';

type BrickBackgroundProps = React.ComponentProps<'div'> & {
  as?: 'div' | 'section';
};

/**
 * The uniform running-bond brick texture (DESIGN.md "Background texture"):
 * edge to edge behind the hero and "Where we work" only, default (subtle)
 * strength per theme, no mask or cleared areas. Headlines, paragraphs and
 * buttons sit directly on it; photo slots and the quote form are solid panels
 * on top.
 *
 * The pattern is its own aria-hidden layer painted with background-colour and
 * a mask, never on the LCP element itself, and it drifts with transform only
 * (stopped under prefers-reduced-motion). Styles: .brick-pattern in globals.css.
 */
export function BrickBackground({ as: Tag = 'div', className, children, ...props }: BrickBackgroundProps) {
  return (
    <Tag className={cn('relative isolate', className)} {...props}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="brick-pattern" />
      </div>
      {children}
    </Tag>
  );
}
