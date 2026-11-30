import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

// DESIGN.md "Components": one action colour (Commonwealth blue), 48px targets,
// 6px corners, labels that name the outcome ("Get my free quote", never
// "Learn more"). Disabled never relies on opacity alone.
const buttonVariants = cva(
  [
    'inline-flex min-h-touch items-center justify-center gap-sm rounded-md border-2 px-5 text-center text-button no-underline',
    'transition-colors duration-150 ease-out',
    '[&_svg]:size-5 [&_svg]:shrink-0',
    'disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-2 disabled:text-text-muted',
  ],
  {
    variants: {
      variant: {
        primary: 'border-transparent bg-primary text-on-primary hover:bg-primary-hover',
        secondary: 'border-primary bg-surface text-primary hover:bg-primary-tint',
        link: 'border-transparent bg-transparent px-sm text-primary underline underline-offset-3 hover:text-primary-hover',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

type BaseButtonProps = Omit<React.ComponentProps<'button'>, 'disabled'> & VariantProps<typeof buttonVariants>;

export type ButtonProps =
  | (BaseButtonProps & {
      asChild?: false;
      disabled?: boolean;
      /** Disables the button, marks it busy and shows a spinner before the label. */
      loading?: boolean;
    })
  | (BaseButtonProps & {
      /** Render the child element (e.g. a next/link <Link>) with button styles. Links cannot be disabled or loading. */
      asChild: true;
      disabled?: never;
      loading?: never;
    });

/**
 * A plain Button is type="button": it never submits a form by accident. Pass
 * type="submit" for the button that sends a form.
 */
function Button({ className, variant, asChild = false, loading = false, disabled, type, children, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant }), className);

  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      type={type ?? 'button'}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
