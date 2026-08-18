import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "card" | "muted" | "ghost";
const variantMap: Record<Variant,string> = {
  default: "",
  card: "rounded-xl border bg-card p-5 shadow-sm",
  muted: "rounded-xl border bg-muted/30 p-3",
  ghost: "rounded-lg bg-transparent",
};

/**
 * Box — container com variante do DS. Substitui "rounded-xl border bg-card p-*".
 */
export function Box({ variant="default", className, ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: Variant }) {
  return <div className={cn(variantMap[variant], className)} {...props} />;
}
