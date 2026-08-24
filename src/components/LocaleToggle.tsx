"use client"

import { Languages } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/context"

export function LocaleToggle() {
  const { locale, setLocale, t } = useI18n()
  const next = locale === "pt-BR" ? ("en" as const) : ("pt-BR" as const)
  const label = locale === "pt-BR" ? "PT-BR" : "EN"
  const title = locale === "pt-BR" ? t("locale.switchToEn") : t("locale.switchToPt")
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLocale(next)}
      title={title}
      aria-label={title}
      className="h-8 gap-1.5 px-2 text-xs font-semibold"
    >
      <Languages className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Button>
  )
}
