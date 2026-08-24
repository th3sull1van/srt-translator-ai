"use client"

import { useEffect, useState } from "react"
import { Bell, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/context"
import { ensureNotificationPermission } from "@/lib/notify"
import { cn } from "@/lib/utils"

export function NotificationPrompt() {
  const { t } = useI18n()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return
    if (Notification.permission === "default") {
      const id = setTimeout(() => setShow(true), 2500)
      return () => clearTimeout(id)
    }
  }, [])

  useEffect(() => {
    if (!show) return
    const check = () => {
      if (Notification.permission !== "default") setShow(false)
    }
    const i = setInterval(check, 1000)
    return () => clearInterval(i)
  }, [show])

  if (!show) return null

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-3 rounded-lg border bg-card p-4 shadow-lg",
        "animate-in slide-in-from-bottom-4 fade-in duration-300"
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"
        >
          <Bell className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t("notificationPrompt.title")}</p>
          <p className="mt-0.5 text-xs text-muted-foreground text-pretty">
            {t("notificationPrompt.body")}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setShow(false)}
          aria-label={t("common.cancel")}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setShow(false)}>
          {t("common.cancel")}
        </Button>
        <Button
          size="sm"
          onClick={async () => {
            await ensureNotificationPermission()
            setShow(false)
          }}
        >
          {t("notificationPrompt.enable")}
        </Button>
      </div>
    </div>
  )
}
