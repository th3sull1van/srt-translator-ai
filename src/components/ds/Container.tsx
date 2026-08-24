import * as React from "react"

import { cn } from "@/lib/utils"

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "default" | "wide" | "narrow"
}

export function Container({
  size = "default",
  className,
  ...props
}: ContainerProps) {
  const sizeMap = {
    narrow: "max-w-3xl",
    default: "max-w-7xl",
    wide: "max-w-[88rem]",
  } as const
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", sizeMap[size], className)}
      {...props}
    />
  )
}
