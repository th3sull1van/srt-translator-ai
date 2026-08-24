import * as React from "react"

import { cn } from "@/lib/utils"

interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  cols?: 1 | 2 | 3 | 4
  colsSm?: 2 | 3
  colsLg?: 2 | 3 | 4
  gap?: "sm" | "md" | "lg"
}

export function Grid({
  cols = 1,
  colsSm,
  colsLg,
  gap = "md",
  className,
  ...props
}: GridProps) {
  const gapMap = { sm: "gap-3", md: "gap-4", lg: "gap-6" } as const
  const colsMap = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" } as const
  return (
    <div
      className={cn(
        "grid grid-cols-1",
        colsMap[cols as 1],
        colsSm && `sm:grid-cols-${colsSm}`,
        colsLg && `lg:grid-cols-${colsLg}`,
        gapMap[gap],
        className
      )}
      {...props}
    />
  )
}
