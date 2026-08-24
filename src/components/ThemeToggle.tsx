"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Monitor, Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useI18n } from "@/i18n/context"

type Theme = "light" | "dark" | "system"

export function ThemeToggle() {
  const { t } = useI18n()
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon-sm" aria-label={t("theme.label")}>
        <Sun aria-hidden />
      </Button>
    )
  }

  const current = (theme as Theme) ?? "system"
  const label =
    current === "system"
      ? t("theme.auto")
      : current === "light"
        ? t("theme.light")
        : t("theme.dark")

  const Icon = current === "dark" || resolvedTheme === "dark" ? Moon : Sun
  // Show monitor glyph when in system mode (since Sun/Moon are just a current state)
  const Glyph = current === "system" ? Monitor : Icon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          title={t("theme.title", { label })}
          aria-label={t("theme.current", { label })}
        >
          <Glyph aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          <Sun aria-hidden /> {t("theme.light")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          <Moon aria-hidden /> {t("theme.dark")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          <Monitor aria-hidden /> {t("theme.auto")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
