import * as React from 'react';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'max-w-full rounded-[9px] border border-[#dce2e8] bg-white px-3 py-[10px] text-[#17212d] outline-none placeholder:text-[#84919e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#139882]',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
