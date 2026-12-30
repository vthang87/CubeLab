import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-[650] transition-colors disabled:pointer-events-none disabled:opacity-35 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
  {
    variants: {
      variant: {
        default: 'border border-border bg-card text-foreground hover:border-primary hover:text-primary',
        primary: 'border border-primary bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_85%,black)] hover:text-primary-foreground min-w-[100px]',
        ghost: 'border-0 bg-transparent text-muted-foreground hover:text-primary',
        outline: 'border border-border bg-card text-[13px] whitespace-nowrap',
        text: 'border-0 bg-transparent p-[4px] text-[13px] text-primary',
      },
      size: {
        default: 'px-4 py-2',
        sm: 'px-2 py-2 text-xs',
        icon: 'min-w-[44px] px-4 py-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
