"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  AlertCircle,
  Ban,
  Bell,
  BellOff,
  Boxes,
  Clock,
  Hash,
  Hourglass,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Zap,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useI18n } from "@/i18n/context"
import { formatDurationShort, formatEta } from "@/lib/format"
import { ensureNotificationPermission, notifyWithSound } from "@/lib/notify"
import { StatusBadge } from "@/lib/status"
import { cn } from "@/lib/utils"

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tooltip,
  tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: React.ReactNode
  hint?: string
  tooltip?: string
  tone?: "default" | "primary" | "warning" | "success" | "destructive"
}) {
  const toneClass = {
    default: "text-foreground",
    primary: "text-primary",
    warning: "text-warning",
    success: "text-success",
    destructive: "text-destructive",
  }[tone]
  const body = (
    <div className="rounded-lg border bg-card p-3">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3" aria-hidden /> {label}
      </div>
      <div className={cn("font-mono text-sm font-semibold tabular-nums", toneClass)}>
        {value}
      </div>
      {hint && (
        <div className="mt-0.5 text-[10px] text-muted-foreground">{hint}</div>
      )}
    </div>
  )
  if (!tooltip) return body
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div tabIndex={0} className="cursor-help outline-none">{body}</div>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

export function TranslationProgress({
  sessionId,
  onDone,
}: {
  sessionId: string
  onDone?: () => void
}) {
  const { t, locale } = useI18n()
  const fmtToken = (n: number) =>
    new Intl.NumberFormat(locale === "en" ? "en-US" : "pt-BR", { maximumFractionDigits: 0 }).format(n)
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(true)
  const lastStatus = useRef<string | null>(null)
  const hasNotified = useRef<Set<string>>(new Set())
  const dataRef = useRef<any>(null)
  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    try {
      const v = localStorage.getItem("notifySound")
      if (v === "0") setSoundOn(false)
    } catch {}
  }, [])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    try {
      localStorage.setItem("notifySound", next ? "1" : "0")
    } catch {}
  }

  useEffect(() => {
    const es = new EventSource(`/api/translations/${sessionId}/stream`)
    es.onmessage = (ev) => {
      try {
        const j = JSON.parse(ev.data)
        if (j.type === "progress") {
          setData(j)
          const s: string = j.status
          if (s && ["COMPLETED", "CANCELLED"].includes(s)) setError(null)
          if (s && s !== lastStatus.current) {
            const prev = lastStatus.current
            lastStatus.current = s
            const terminal = [
              "COMPLETED",
              "FAILED",
              "NEEDS_REVIEW",
              "CANCELLED",
              "PAUSED",
            ]
            if (terminal.includes(s) && prev !== s) {
              const key = `${sessionId}-${s}`
              if (!hasNotified.current.has(key)) {
                hasNotified.current.add(key)
                const idShort = sessionId.slice(0, 8)
                const total = j.total ?? j.progress?.total ?? "?"
                ensureNotificationPermission().catch(() => {})
                if (soundOn) {
                  if (s === "COMPLETED")
                    notifyWithSound(
                      "completed",
                      t("notify.completedTitle"),
                      t("notify.completedBody", {
                        id: idShort,
                        count: String(total),
                      })
                    )
                  else if (s === "FAILED")
                    notifyWithSound(
                      "error",
                      t("notify.errorTitle"),
                      t("notify.errorBody", { id: idShort })
                    )
                  else if (s === "NEEDS_REVIEW")
                    notifyWithSound(
                      "error",
                      t("notify.reviewTitle"),
                      t("notify.reviewBody", { id: idShort })
                    )
                  else if (s === "PAUSED")
                    notifyWithSound(
                      "paused",
                      t("notify.pausedTitle"),
                      t("notify.pausedBody", { id: idShort })
                    )
                  else if (s === "CANCELLED")
                    notifyWithSound(
                      "cancelled",
                      t("notify.cancelledTitle"),
                      t("notify.cancelledBody", { id: idShort })
                    )
                }
                // toast backup
                if (s === "COMPLETED")
                  toast.success(t("notify.completedBody", { id: idShort, count: String(total) }))
                if (s === "FAILED")
                  toast.error(t("notify.errorBody", { id: idShort }))
                if (s === "NEEDS_REVIEW")
                  toast.warning(t("notify.reviewBody", { id: idShort }))
              }
            }
          }
        }
        if (j.type === "error") setError(j.message)
      } catch {}
    }
    es.onerror = () => {
      if (
        dataRef.current &&
        ["COMPLETED", "CANCELLED", "FAILED", "NEEDS_REVIEW"].includes(
          dataRef.current.status
        )
      )
        return
      setError(t("translation.progress.sseError"))
    }
    return () => es.close()
  }, [sessionId, t, soundOn])

  const ctl = async (action: string) => {
    const res = await fetch(`/api/translations/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    })
    const j = await res.json()
    if (!res.ok) toast.error(j.error ?? t("common.error"))
    if (action === "resume") window.location.reload()
  }

  const doneFired = useRef(false)
  useEffect(() => {
    if (data?.status === "COMPLETED" || data?.status === "NEEDS_REVIEW") {
      if (!doneFired.current) {
        doneFired.current = true
        onDone?.()
      }
    } else {
      doneFired.current = false
    }
  }, [data?.status, onDone])

  if (!data) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className="size-2 animate-pulse rounded-full bg-amber-500"
              aria-hidden
            />
            {t("translation.progress.connecting")}
          </p>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={toggleSound}>
                {soundOn ? <Bell aria-hidden /> : <BellOff aria-hidden />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("notify.soundToggle")}</TooltipContent>
          </Tooltip>
        </CardContent>
        {error && (
          <p className="px-4 pb-3 text-xs text-warning">{error}</p>
        )}
      </Card>
    )
  }

  const pct = data.total
    ? Math.round((data.completed / data.total) * 1000) / 10
    : 0
  const isRunning = data.status === "TRANSLATING"
  const isDone = data.status === "COMPLETED"
  const isError = data.status === "FAILED" || data.status === "NEEDS_REVIEW"
  const isCancelling = data.status === "CANCELLING"
  const tone = isDone ? "success" : isError ? "destructive" : isRunning ? "warning" : "primary"

  return (
    <Card className="overflow-hidden">
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-px",
          isDone
            ? "bg-gradient-to-r from-transparent via-success to-transparent"
            : isError
              ? "bg-gradient-to-r from-transparent via-destructive to-transparent"
              : isRunning
                ? "bg-gradient-to-r from-transparent via-warning to-transparent"
                : "bg-gradient-to-r from-transparent via-primary to-transparent"
        )}
      />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <StatusBadge status={data.status} />
            <span className="text-xs font-normal text-muted-foreground">
              {data.completed} / {data.total} ·{" "}
              <span className="font-mono tabular-nums">{pct}%</span>
            </span>
          </CardTitle>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={toggleSound}>
                {soundOn ? <Bell aria-hidden /> : <BellOff aria-hidden />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("notify.soundToggle")}</TooltipContent>
          </Tooltip>
        </div>
        <Progress
          value={pct}
          tone={tone}
          className="mt-3 h-1.5"
        />
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          <StatTile
            icon={Clock}
            label={t("translation.progress.elapsedShort")}
            value={
              data.elapsedMs != null ? formatDurationShort(data.elapsedMs) : "—"
            }
            tooltip={t("translation.progress.elapsedTooltip")}
          />
          <StatTile
            icon={Zap}
            label="tok/s"
            value={
              data.tokensPerSecond != null
                ? t("translation.progress.tokensPerSecond", {
                    count: String(data.tokensPerSecond),
                  })
                : "—"
            }
            tooltip={t("translation.progress.tokensPerSecondTooltip")}
          />
          <StatTile
            icon={Hash}
            label={t("translation.progress.tokens")}
            value={
              data.tokenUsage
                ? `${fmtToken(data.tokenUsage.input)} / ${fmtToken(data.tokenUsage.output)}`
                : "—"
            }
            hint={t("translation.progress.tokensHint")}
            tooltip={t("translation.progress.tokensTooltip")}
          />
          <StatTile
            icon={Boxes}
            label={t("translation.progress.batchShort")}
            value={
              data.currentBatch
                ? `#${data.currentBatch.batchNumber} / ${data.total}`
                : "—"
            }
            hint={
              data.currentBatch && (data.currentBatch.attempts ?? 1) > 1
                ? t("translation.progress.batchAttempts", {
                    count: String(data.currentBatch.attempts),
                  })
                : undefined
            }
            tooltip={t("translation.progress.batchTooltip")}
          />
          <StatTile
            icon={Timer}
            label={t("translation.progress.etaBatchShort")}
            value={
              data.etaBatchMs != null
                ? formatEta(data.etaBatchMs)
                : data.avgLatencyMs != null
                  ? formatDurationShort(data.avgLatencyMs)
                  : "—"
            }
            hint={
              data.currentBatch
                ? `${t("translation.progress.batchTime", {
                    time:
                      data.batchElapsedMs != null
                        ? formatDurationShort(data.batchElapsedMs)
                        : "—",
                  })} · ${t("translation.progress.avgLatency", {
                    time:
                      data.avgLatencyMs != null
                        ? formatDurationShort(data.avgLatencyMs)
                        : "—",
                  })}${data.translating > 1 ? ` · +${data.translating - 1}` : ""}`
                : undefined
            }
            tooltip={t("translation.progress.etaBatchTooltip")}
          />
          <StatTile
            icon={Hourglass}
            label={t("translation.progress.etaTotalShort")}
            value={data.etaTotalMs != null ? formatEta(data.etaTotalMs) : "—"}
            tooltip={t("translation.progress.etaTotalTooltip")}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {data.failed > 0 && (
            <Badge variant="destructive" className="gap-1">
              <AlertCircle aria-hidden />
              {t("translation.progress.failures", { count: String(data.failed) })}
            </Badge>
          )}
          {data.pending != null && data.pending > 0 && (
            <Badge variant="soft" className="gap-1">
              <Hourglass aria-hidden />
              {t("translation.progress.pending", { count: data.pending })}
            </Badge>
          )}
        </div>

        {error && (
          <p className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {(data.status === "TRANSLATING" || data.status === "PREPARING") && (
            <>
              <Button variant="outline" size="sm" onClick={() => ctl("pause")}>
                <Pause aria-hidden /> {t("translation.progress.pause")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => ctl("cancel")}>
                <Ban aria-hidden /> {t("translation.progress.cancel")}
              </Button>
            </>
          )}
          {data.status === "PENDING" && (
            <>
              {data.completed > 0 && data.completed < data.total ? (
                <Button variant="default" size="sm" onClick={() => ctl("resume")}>
                  <Play aria-hidden /> {t("translation.progress.resume")}
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => ctl("pause")}>
                  <Pause aria-hidden /> {t("translation.progress.pause")}
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => ctl("cancel")}>
                <Ban aria-hidden /> {t("translation.progress.cancel")}
              </Button>
            </>
          )}
          {data.status === "PAUSED" && (
            <Button size="sm" onClick={() => ctl("resume")}>
              <Play aria-hidden /> {t("translation.progress.resume")}
            </Button>
          )}
          {isCancelling && (
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-orange-500" />
              {t("translation.progress.cancelling")}
            </span>
          )}
          {(data.status === "FAILED" || data.status === "NEEDS_REVIEW") && (
            <>
              <Button variant="outline" size="sm" onClick={() => ctl("retry")}>
                <RotateCcw aria-hidden /> {t("translation.progress.retry")}
              </Button>
              <Button size="sm" onClick={() => ctl("resume")}>
                <Play aria-hidden /> {t("translation.progress.resume")}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
