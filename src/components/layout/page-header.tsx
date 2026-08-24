import * as React from "react"

import { cn } from "@/lib/utils"

interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: React.ReactNode
  description?: React.ReactNode
  eyebrow?: React.ReactNode
  actions?: React.ReactNode
  size?: "default" | "sm"
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  size = "default",
  className,
  ...props
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        size === "sm" ? "mb-3" : "mb-6",
        className
      )}
      {...props}
    >
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {eyebrow}
          </div>
        )}
        <h1
          className={cn(
            "font-semibold tracking-tight text-balance",
            size === "sm" ? "text-lg" : "text-2xl sm:text-3xl"
          )}
        >
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              "text-sm text-muted-foreground text-pretty",
              size === "sm" ? "max-w-xl" : "max-w-2xl"
            )}
          >
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
