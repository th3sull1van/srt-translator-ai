import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Container — largura máxima centralizada. Substitui "mx-auto max-w-7xl px-4".
 */
export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto max-w-7xl px-4", className)} {...props} />;
}
