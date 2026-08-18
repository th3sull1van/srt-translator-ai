import * as React from "react";
import { cn } from "@/lib/utils";

type Gap = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
const gapMap: Record<Gap, string> = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
  "2xl": "gap-10",
};

/**
 * Stack — layout vertical (flex col). Substitui className="flex flex-col gap-*".
 * Tailwind fica aqui dentro. Páginas usam <Stack gap="md"> em vez de className.
 */
export function Stack({
  gap = "md",
  align,
  className,
  as: Comp = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { gap?: Gap; align?: "start"|"center"|"end"|"stretch"; as?: React.ElementType }) {
  return (
    <Comp
      className={cn("flex flex-col", gapMap[gap], align && ({start:"items-start",center:"items-center",end:"items-end",stretch:"items-stretch"} as const)[align], className)}
      {...props}
    />
  );
}
