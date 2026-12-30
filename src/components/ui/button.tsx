import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[9px] text-sm font-[650] transition-colors disabled:pointer-events-none disabled:opacity-35 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#139882]',
  {
    variants: {
      variant: {
        default: 'border border-[#dce2e8] bg-white text-[#17212d] hover:border-[#126e60] hover:text-[#126e60]',
        primary: 'border border-[#126e60] bg-[#126e60] text-white hover:bg-[#0c554a] hover:text-white min-w-[100px]',
        ghost: 'border-0 bg-transparent text-[#667483] hover:text-[#126e60]',
        outline: 'border border-[#dce2e8] bg-white text-[13px] whitespace-nowrap',
        text: 'border-0 bg-transparent p-[3px] text-[13px] text-[#126e60]',
      },
      size: {
        default: 'px-[14px] py-[10px]',
        sm: 'px-[10px] py-[6px] text-xs',
        icon: 'min-w-[44px] px-[14px] py-[10px]',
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
