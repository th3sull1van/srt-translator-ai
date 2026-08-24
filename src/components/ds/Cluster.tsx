import * as React from "react"

import { cn } from "@/lib/utils"

type Gap = "xs" | "sm" | "md" | "lg"
const gapMap: Record<Gap, string> = {
  xs: "gap-1.5",
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
}

const alignMap = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
} as const

const justifyMap = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
} as const

interface ClusterProps extends React.HTMLAttributes<HTMLElement> {
  gap?: Gap
  align?: keyof typeof alignMap
  justify?: keyof typeof justifyMap
  as?: React.ElementType
}

export function Cluster({
  gap = "sm",
  align = "center",
  justify = "start",
  as: Comp = "div",
  className,
  ...props
}: ClusterProps) {
  return (
    <Comp
      className={cn(
        "flex flex-wrap",
        gapMap[gap],
        alignMap[align],
        justifyMap[justify],
        className
      )}
      {...props}
    />
  )
}
