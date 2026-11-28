import React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as PopoverPrimitive from '@radix-ui/react-popover';

export function TooltipProvider({children}) {
  return <TooltipPrimitive.Provider delayDuration={180} skipDelayDuration={150}>{children}</TooltipPrimitive.Provider>;
}

export function Hint({children,content,side='top',className='',disabled=false}) {
  const [open,setOpen]=React.useState(false);
  React.useEffect(()=>{if(disabled)setOpen(false)},[disabled]);
  return <TooltipPrimitive.Root open={!disabled&&open} onOpenChange={next=>setOpen(!disabled&&next)}>
    <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content className={`ui-tooltip ${className}`} side={side} sideOffset={8} collisionPadding={12}>
        {content}<TooltipPrimitive.Arrow className="ui-tooltip-arrow" width={9} height={5}/>
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  </TooltipPrimitive.Root>;
}

export function Popover({open,onOpenChange,trigger,children}) {
  return <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
    <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content className="ui-popover" align="end" sideOffset={8} collisionPadding={16}>
        {children}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  </PopoverPrimitive.Root>;
}
