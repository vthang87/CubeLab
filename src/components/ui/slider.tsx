import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

function Slider({ className, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root data-slot="slider" className={cn('relative flex w-full touch-none items-center select-none', className)} {...props}>
      <SliderPrimitive.Track className="relative h-[7px] w-full grow overflow-hidden rounded-full bg-[#edf0f2]">
        <SliderPrimitive.Range className="absolute h-full bg-[#126e60]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block size-4 rounded-full border border-[#126e60] bg-white shadow-sm outline-none" />
    </SliderPrimitive.Root>
  );
}

export { Slider };
