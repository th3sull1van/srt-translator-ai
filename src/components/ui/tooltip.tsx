"use client";
import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

const TooltipProvider = TooltipPrimitive.Provider;
const TooltipRoot = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;
const TooltipPortal = TooltipPrimitive.Portal;
const TooltipContentPrimitive = TooltipPrimitive.Content;

export function Tooltip({ content, children, side="top", className }: { content: React.ReactNode; children: React.ReactNode; side?: "top"|"bottom"|"left"|"right"; className?: string }) {
  return (
    <TooltipProvider delayDuration={250}>
      <TooltipRoot>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipPortal>
          <TooltipContentPrimitive
            side={side}
            sideOffset={6}
            className={cn(
              "z-50 w-72 max-w-[min(18rem,90vw)] rounded-xl border bg-popover px-3 py-2 text-xs leading-relaxed shadow-xl",
              "bg-popover text-popover-foreground opacity-100 backdrop-blur-none",
              "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
              className
            )}
            style={{ backgroundColor: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))" }}
          >
            {content}
          </TooltipContentPrimitive>
        </TooltipPortal>
      </TooltipRoot>
    </TooltipProvider>
  );
}

export { TooltipProvider, TooltipRoot, TooltipTrigger, TooltipPortal, TooltipContentPrimitive as TooltipContent };
