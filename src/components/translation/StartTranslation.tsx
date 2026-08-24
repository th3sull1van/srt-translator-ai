"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  BookText,
  Cpu,
  Flag,
  Languages,
  Layers,
  List,
  Loader2,
  Palette,
  Save,
  Sparkles,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useI18n } from "@/i18n/context"
import { StatusBadge } from "@/lib/status"
import {
  STYLES,
  PRIORITIES,
  styleLabelKey,
  priorityLabelKey,
} from "@/config/profiles"

type Props = {
  projectId: string
  targetLang: string
  sourceLang: string
  initialSettings?: any
  activeSession?: any | null
  onStarted: (id: string) => void
  onSaved?: () => void
}

const CONCURRENCY = [1, 2, 4, 8, 12, 16]

export function StartTranslation({
  projectId,
  targetLang,
  sourceLang,
  initialSettings,
  activeSession,
  onStarted,
  onSaved,
}: Props) {
  const { t } = useI18n()
  const [providers, setProviders] = useState<any[]>([])
  const [providerId, setProviderId] = useState(
    initialSettings?.providerId ?? ""
  )
  const [model, setModel] = useState(initialSettings?.model ?? "")
  const [models, setModels] = useState<string[]>([])
  const [profile, setProfile] = useState({
    style: initialSettings?.profile?.style ?? "Equilibrado",
    priority: initialSettings?.profile?.priority ?? "Equilíbrio",
  })
  const [concurrency, setConcurrency] = useState(
    initialSettings?.concurrency ?? 4
  )
  const [glossaryText, setGlossaryText] = useState(
    initialSettings?.glossary?.length
      ? initialSettings.glossary
          .map((g: any) => `${g.sourceTerm} → ${g.targetTerm}`)
          .join("\n")
      : ""
  )
  const [loadingModels, setLoadingModels] = useState(false)
  const [starting, setStarting] = useState(false)
  const [saving, setSaving] = useState(false)


  useEffect(() => {
    if (!activeSession) return
    try {
      const s = activeSession.settings
        ? typeof activeSession.settings === "string"
          ? JSON.parse(activeSession.settings)
          : activeSession.settings
        : null
      if (activeSession.providerId) setProviderId(activeSession.providerId)
      if (activeSession.model) setModel(activeSession.model)
      if (s?.profile)
        setProfile({
          style: s.profile.style ?? "Equilibrado",
          priority: s.profile.priority ?? "Equilíbrio",
        })
      if (activeSession.concurrency != null)
        setConcurrency(activeSession.concurrency)
      if (s?.glossary?.length)
        setGlossaryText(
          s.glossary
            .map((g: any) => `${g.sourceTerm} → ${g.targetTerm}`)
            .join("\n")
        )
      else if (s && !s.glossary?.length) setGlossaryText("")
    } catch {}
  }, [activeSession?.id])

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then(setProviders)
  }, [])

  useEffect(() => {
    if (!providers.length) return
    if (
      !providerId ||
      (initialSettings?.providerId &&
        !providers.some((p) => p.id === initialSettings.providerId))
    ) {
      setProviderId(providers[0].id)
    }
  }, [providers, providerId, initialSettings?.providerId])

  useEffect(() => {
    if (!providerId) return
    if (initialSettings?.model) return
    if (activeSession?.model) return
    const p = providers.find((x) => x.id === providerId)
    if (p && !model) setModel(p.defaultModel ?? "")
  }, [providerId, providers, initialSettings?.model, activeSession?.model, model])

  const loadModels = async () => {
    if (!providerId) return
    setLoadingModels(true)
    try {
      const res = await fetch(`/api/providers/${providerId}/models`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setModels(data.map((m: any) => m.id ?? m))
        toast.success(t("settings.modelsLoaded", { count: data.length }))
      } else {
        toast.error(data.error ?? t("common.error"))
      }
    } catch {
      toast.error(t("common.error"))
    } finally {
      setLoadingModels(false)
    }
  }


  const buildPayload = () => {
    const glossary = glossaryText
      .split("\n")
      .filter(Boolean)
      .map((line: string) => {
        const [a, b] = line.split("→").map((s: string) => s.trim())
        if (!a || !b) return null
        return { sourceTerm: a, targetTerm: b }
      })
      .filter(Boolean) as any[]
    return {
      projectId,
      providerId,
      model: model || "gpt-4o-mini",
      sourceLang,
      targetLang,
      profile: {
        style: profile.style,
        formality: "Neutro",
        priority: profile.priority,
        subtitleConcision: true,
        literalness: "Equilibrado",
        naturalness: "Alta",
      },
      glossary,
      batchConfig: {
        targetTokens: 1800,
        minSubtitles: 6,
        maxSubtitles: 24,
        contextBefore: 10,
        contextAfter: 5,
      },
      concurrency,
    }
  }

  const start = async () => {
    setStarting(true)
    try {
      const payload = buildPayload()
      const res = await fetch("/api/translations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? t("translation.start.fail"))
        return
      }
      onStarted(data.sessionId)
    } finally {
      setStarting(false)
    }
  }

  const saveSessionConfig = async () => {
    if (!activeSession) return
    setSaving(true)
    try {
      const payload = buildPayload()
      const res = await fetch(`/api/translations/${activeSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateConfig", ...payload }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? t("common.error"))
        return
      }
      toast.success(t("common.saved"))
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" aria-hidden />
            {t("translation.start.title")}
          </CardTitle>
          {activeSession && (
            <div className="flex items-center gap-2 truncate text-xs text-muted-foreground">
              <span className="truncate">
                {t("projects.editingSession", {
                  name: activeSession.name ?? activeSession.id.slice(0, 6),
                })}
              </span>
              <StatusBadge status={activeSession.status} className="text-[10px]" />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Cpu className="size-3" aria-hidden />
              {t("translation.start.provider")}
            </Label>
            <Select value={providerId} onValueChange={setProviderId}>
              <SelectTrigger>
                <SelectValue placeholder={t("common.search")} className="min-w-0 truncate" />
              </SelectTrigger>
              <SelectContent className="w-[var(--radix-select-trigger-width)]">
                {providers.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="flex w-full min-w-0 items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="min-w-0 truncate text-muted-foreground">
                        {p.baseUrl}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!providers.length && (
              <p className="text-xs text-warning">
                {t("translation.start.noProvider")}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Zap className="size-3" aria-hidden />
              {t("translation.start.model")}
            </Label>
            <div className="flex gap-2">
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={t("translation.start.modelPlaceholder")}
                className="font-mono"
              />
              <Button
                onClick={loadModels}
                disabled={loadingModels || !providerId}
                variant="outline"
                size="sm"
              >
                <List aria-hidden />
                {loadingModels ? "…" : t("translation.start.list")}
              </Button>
            </div>
            {models.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {models.slice(0, 12).map((m, i) => (
                  <button
                    key={`${m}-${i}`}
                    onClick={() => setModel(m)}
                    className="rounded-md border bg-background px-2 py-0.5 font-mono text-[11px] transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Palette className="size-3" aria-hidden />
              {t("translation.start.style")}
            </Label>
            <Select
              value={profile.style}
              onValueChange={(v) => setProfile((p) => ({ ...p, style: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STYLES.map((s) => {
                  const key = styleLabelKey(s)
                  return (
                    <SelectItem key={s} value={s}>
                      {key ? t(key) : s}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Flag className="size-3" aria-hidden />
              {t("translation.start.priority")}
            </Label>
            <Select
              value={profile.priority}
              onValueChange={(v) => setProfile((p) => ({ ...p, priority: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((s) => {
                  const key = priorityLabelKey(s)
                  return (
                    <SelectItem key={s} value={s}>
                      {key ? t(key) : s}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Layers className="size-3" aria-hidden />
              {t("translation.start.concurrency")}
            </Label>
            <Select
              value={String(concurrency)}
              onValueChange={(v) => setConcurrency(parseInt(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONCURRENCY.map((c) => (
                  <SelectItem key={c} value={String(c)}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {concurrency <= 4
                ? t("translation.start.concurrencyHint.conservative")
                : concurrency <= 8
                  ? t("translation.start.concurrencyHint.moderate")
                  : t("translation.start.concurrencyHint.aggressive")}
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="flex items-center gap-1.5">
              <BookText className="size-3" aria-hidden />
              {t("translation.start.glossary")}
            </Label>
            <Textarea
              value={glossaryText}
              onChange={(e) => setGlossaryText(e.target.value)}
              placeholder={t("translation.start.glossaryPlaceholder")}
              rows={3}
              className="font-mono text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {activeSession && (
            <Button
              onClick={saveSessionConfig}
              disabled={saving || !providerId || !model}
              variant="outline"
              size="sm"
            >
              <Save aria-hidden />
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          )}
          <Button
            onClick={start}
            disabled={!providerId || !model || starting}
            size="sm"
          >
            {starting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                {t("translation.start.starting")}
              </>
            ) : (
              <>
                <Languages aria-hidden />
                {t("translation.start.translate")}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
