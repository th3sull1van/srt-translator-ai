"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  CheckCircle2,
  Cpu,
  Globe,
  KeyRound,
  List,
  Pencil,
  Plug,
  Plus,
  Save,
  Server,
  Trash2,
  User,
  XCircle,
} from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { useI18n } from "@/i18n/context"
import { cn } from "@/lib/utils"

type Provider = {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  defaultModel: string
}

type Editing = {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  defaultModel: string
}

function ModelChips({
  models,
  onPick,
}: {
  models: string[]
  onPick: (m: string) => void
}) {
  if (!models.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {models.slice(0, 20).map((m, i) => (
        <button
          key={`${m}-${i}`}
          type="button"
          onClick={() => onPick(m)}
          className="rounded-md border bg-background px-2 py-0.5 font-mono text-[11px] transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {m}
        </button>
      ))}
    </div>
  )
}

function ProviderAvatar({ name }: { name: string }) {
  const ch = (name?.[0] ?? "?").toUpperCase()
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary/20 to-primary/5 text-sm font-semibold text-primary"
    >
      {ch}
    </span>
  )
}

export default function SettingsPage() {
  const { t } = useI18n()
  const [providers, setProviders] = useState<Provider[]>([])
  const [form, setForm] = useState({
    name: "",
    baseUrl: "",
    apiKey: "",
    defaultModel: "",
  })
  const [editing, setEditing] = useState<Editing | null>(null)
  const [testResult, setTestResult] = useState<{
    ok: boolean
    message: string
    latencyMs?: number
  } | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [testing, setTesting] = useState(false)
  const [listing, setListing] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const r = await fetch("/api/providers")
    const data = await r.json()
    setProviders(Array.isArray(data) ? data : [])
  }
  useEffect(() => {
    load()
  }, [])

  const reset = () => {
    setForm({ name: "", baseUrl: "", apiKey: "", defaultModel: "" })
    setEditing(null)
    setTestResult(null)
    setModels([])
  }

  const add = async () => {
    setSaving(true)
    try {
      const payload: any = { ...form }
      if (editing && form.apiKey.includes("•")) delete payload.apiKey
      const res = editing
        ? await fetch(`/api/providers/${editing.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/providers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? t("settings.failSave"))
        return
      }
      toast.success(t("common.saved"))
      reset()
      load()
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (p: Provider) => {
    setEditing({
      id: p.id,
      name: p.name,
      baseUrl: p.baseUrl,
      apiKey: p.apiKey ?? "",
      defaultModel: p.defaultModel,
    })
    setForm({
      name: p.name ?? "",
      baseUrl: p.baseUrl ?? "",
      apiKey: "",
      defaultModel: p.defaultModel ?? "",
    })
    setTestResult(null)
  }

  const remove = async (id: string) => {
    if (!confirm(t("settings.confirmDelete"))) return
    const res = await fetch(`/api/providers/${id}`, { method: "DELETE" })
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      toast.error(d.error ?? t("settings.failRemove"))
      return
    }
    toast.success(t("common.removed"))
    if (editing?.id === id) reset()
    load()
  }

  const test = async () => {
    const baseUrl = editing ? form.baseUrl || editing.baseUrl : form.baseUrl
    const apiKey = form.apiKey || editing?.apiKey || ""
    const model = form.defaultModel || editing?.defaultModel || ""
    if (!baseUrl || !apiKey) {
      setTestResult({ ok: false, message: t("settings.needUrlKey") })
      return
    }
    if (apiKey.includes("•")) {
      setTestResult({ ok: false, message: t("settings.keepKey") })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch("/api/providers/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, apiKey, model }),
      })
      const data = await res.json()
      setTestResult({
        ok: !!data.ok,
        message: data.message,
        latencyMs: data.latencyMs,
      })
    } finally {
      setTesting(false)
    }
  }

  const listModels = async () => {
    const baseUrl = editing ? form.baseUrl || editing.baseUrl : form.baseUrl
    const apiKey = form.apiKey || editing?.apiKey || ""
    if (!baseUrl || !apiKey) {
      toast.error(t("settings.needUrlKey"))
      return
    }
    if (apiKey.includes("•")) {
      toast.error(t("settings.keepKey"))
      return
    }
    setListing(true)
    try {
      const res = await fetch("/api/providers/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, apiKey }),
      })
      const data = await res.json()
      if (Array.isArray(data)) {
        setModels(data.map((m: any) => m?.id ?? String(m)))
        toast.success(t("settings.modelsLoaded", { count: data.length }))
      } else {
        toast.error(data.error ?? t("common.error"))
      }
    } finally {
      setListing(false)
    }
  }

  const isEditing = !!editing
  const showName = isEditing ? form.name || editing!.name : form.name
  const showUrl = isEditing ? form.baseUrl || editing!.baseUrl : form.baseUrl
  const showModel = isEditing ? form.defaultModel || editing!.defaultModel : form.defaultModel

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("settings.title")}
        description={t("settings.description")}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Server className="size-4 text-muted-foreground" aria-hidden />
                  {isEditing
                    ? t("settings.editing", { name: editing!.name })
                    : t("settings.addProvider")}
                </CardTitle>
                <CardDescription>
                  {isEditing
                    ? t("settings.editingDescription")
                    : t("settings.addProviderDescription")}
                </CardDescription>
              </div>
              {isEditing && (
                <Badge variant="muted" size="sm" className="font-mono">
                  #{editing.id.slice(0, 6)}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="provider-name" className="flex items-center gap-1.5">
                <User className="size-3" aria-hidden />
                {t("settings.name")}
              </Label>
              <Input
                id="provider-name"
                value={showName}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("settings.namePlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="provider-url" className="flex items-center gap-1.5">
                <Globe className="size-3" aria-hidden />
                {t("settings.baseUrl")}
              </Label>
              <Input
                id="provider-url"
                value={showUrl}
                onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                placeholder={t("settings.baseUrlPlaceholder")}
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="provider-key" className="flex items-center gap-1.5">
                  <KeyRound className="size-3" aria-hidden />
                  {t("settings.apiKey")}
                </Label>
                {isEditing && (
                  <span className="text-[11px] text-muted-foreground">
                    {t("settings.apiKeyHint")}
                  </span>
                )}
              </div>
              <Input
                id="provider-key"
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                placeholder={isEditing ? t("settings.apiKeyPlaceholder") : t("settings.apiKeyFull")}
                type="password"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="provider-model" className="flex items-center gap-1.5">
                <Cpu className="size-3" aria-hidden />
                {t("settings.defaultModel")}
              </Label>
              <Input
                id="provider-model"
                value={showModel}
                onChange={(e) =>
                  setForm({ ...form, defaultModel: e.target.value })
                }
                placeholder={t("settings.modelPlaceholder")}
                className="font-mono"
              />
            </div>

            {models.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  {t("settings.availableModels")}
                </Label>
                <ModelChips
                  models={models}
                  onPick={(m) => setForm({ ...form, defaultModel: m })}
                />
              </div>
            )}

            {testResult && (
              <div
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                  testResult.ok
                    ? "border-success/30 bg-success/5 text-success"
                    : "border-destructive/30 bg-destructive/5 text-destructive"
                )}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                )}
                <div className="flex-1 text-pretty">
                  <p>
                    {testResult.ok
                      ? t("settings.ok", {
                          msg: testResult.message,
                          ms: String(testResult.latencyMs ?? 0),
                        })
                      : t("settings.fail", { msg: testResult.message })}
                  </p>
                </div>
              </div>
            )}

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={test} disabled={!showUrl || testing} variant="outline" size="sm">
                  <Plug aria-hidden />
                  {testing ? t("settings.testing") : t("settings.testConnection")}
                </Button>
                <Button onClick={listModels} disabled={!showUrl || listing} variant="outline" size="sm">
                  <List aria-hidden />
                  {listing ? t("settings.listing") : t("settings.listModels")}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                {isEditing && (
                  <Button onClick={reset} variant="ghost" size="sm">
                    {t("common.cancel")}
                  </Button>
                )}
                <Button
                  onClick={add}
                  disabled={
                    saving ||
                    (isEditing
                      ? !showName
                      : !form.name || !form.baseUrl || (!isEditing && !form.apiKey))
                  }
                  size="sm"
                >
                  {isEditing ? (
                    <>
                      <Save aria-hidden />
                      {saving ? t("common.saving") : t("common.save")}
                    </>
                  ) : (
                    <>
                      <Plus aria-hidden />
                      {t("common.add")}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="size-4 text-muted-foreground" aria-hidden />
              {t("settings.registered")}
            </CardTitle>
            <CardDescription>
              {t("settings.registeredCount", { count: providers.length })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {providers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
                <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                  <Server className="size-5" aria-hidden />
                </span>
                <p className="text-sm text-muted-foreground">{t("settings.none")}</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[28rem] pr-2">
                <ul className="space-y-2">
                  {providers.map((p) => (
                    <li
                      key={p.id}
                      className="group flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-accent/30"
                    >
                      <ProviderAvatar name={p.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {p.name}{" "}
                          <span className="font-mono text-xs text-muted-foreground">
                            · {p.defaultModel}
                          </span>
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {p.baseUrl}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t("common.actions")}
                          >
                            <Pencil aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => startEdit(p)}>
                            <Pencil aria-hidden /> {t("common.edit")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => remove(p.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 aria-hidden /> {t("common.remove")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
