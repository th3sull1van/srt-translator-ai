import * as React from "react"

import { cn } from "@/lib/utils"

type Gap = "xs" | "sm" | "md" | "lg" | "xl" | "2xl"
const gapMap: Record<Gap, string> = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
  "2xl": "gap-10",
}

const alignMap = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
} as const

interface StackProps extends React.HTMLAttributes<HTMLElement> {
  gap?: Gap
  align?: keyof typeof alignMap
  as?: React.ElementType
}

export function Stack({
  gap = "md",
  align,
  as: Comp = "div",
  className,
  ...props
}: StackProps) {
  return (
    <Comp
      className={cn(
        "flex flex-col",
        gapMap[gap],
        align && alignMap[align],
        className
      )}
      {...props}
    />
  )
}
