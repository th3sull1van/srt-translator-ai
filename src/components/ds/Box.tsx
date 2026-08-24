import * as React from "react"

import { cn } from "@/lib/utils"

type Variant = "default" | "card" | "muted" | "ghost"
const variantMap: Record<Variant, string> = {
  default: "",
  card: "rounded-xl border bg-card shadow-xs",
  muted: "rounded-xl border bg-muted/40",
  ghost: "rounded-lg bg-transparent",
}

interface BoxProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: Variant
}

export function Box({ variant = "default", className, ...props }: BoxProps) {
  return <div className={cn(variantMap[variant], className)} {...props} />
}
