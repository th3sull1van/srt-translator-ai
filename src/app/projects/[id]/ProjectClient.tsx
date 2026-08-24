"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Eye,
  Hash,
  Languages,
  Layers,
  MoreHorizontal,
  Pencil,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"

import { SubtitleEditor } from "@/components/subtitles/Editor"
import { StartTranslation } from "@/components/translation/StartTranslation"
import { TranslationProgress } from "@/components/translation/TranslationProgress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useI18n } from "@/i18n/context"
import { formatApprox } from "@/lib/tokens/estimate"
import { StatusBadge } from "@/lib/status"

export function ProjectClient({
  project,
  subs: initialSubs,
  lastSession,
  sessions,
}: any) {
  const { t, plural, locale } = useI18n()
  const [activeSession, setActiveSession] = useState<string | null>(
    lastSession?.id ?? null
  )
  const [activeSessionData, setActiveSessionData] = useState<any | null>(
    lastSession ?? null
  )
  const [subs, setSubs] = useState(initialSubs)
  const [sessionsState, setSessionsState] = useState<any[]>(sessions ?? [])
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const projectIdRef = useRef(project.id)
  useEffect(() => {
    projectIdRef.current = project.id
  }, [project.id])

  const sessionsKey = (sessions ?? [])
    .map((s: any) => s.id + ":" + s.updatedAt)
    .join("|")
  const lastKeyRef = useRef<string | null>(null)
  useEffect(() => {
    if (sessionsKey === lastKeyRef.current) return
    lastKeyRef.current = sessionsKey
    setSessionsState(sessions ?? [])
  }, [sessionsKey])
  useEffect(() => {
    if (activeSession) {
      const found = sessionsState.find((s: any) => s.id === activeSession)
      const cur = found ?? lastSession ?? null
      setActiveSessionData((prev: any) => {
        if (!prev && !cur) return prev
        if (
          prev?.id !== cur?.id ||
          prev?.updatedAt !== cur?.updatedAt ||
          prev?.name !== cur?.name ||
          prev?.status !== cur?.status
        )
          return cur
        return prev
      })
    } else {
      setActiveSessionData((prev: any) => (prev ? null : prev))
    }
  }, [activeSession, sessionsState, lastSession])

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectIdRef.current}`)
    const data = await res.json()
    if (data.subtitles) {
      setSubs((prev: any[]) => {
        if (
          prev.length === data.subtitles.length &&
          prev[0]?.id === data.subtitles[0]?.id &&
          prev[prev.length - 1]?.id ===
            data.subtitles[data.subtitles.length - 1]?.id
        ) {
          const dirty = data.subtitles.some(
            (s: any, i: number) =>
              s.translatedText !== prev[i]?.translatedText ||
              s.status !== prev[i]?.status
          )
          if (!dirty) return prev
        }
        return data.subtitles
      })
    }
    if (data.sessions) {
      const nextKey = (data.sessions as any[])
        .map((s: any) => s.id + ":" + s.updatedAt)
        .join("|")
      if (nextKey !== lastKeyRef.current) {
        lastKeyRef.current = nextKey
        setSessionsState(data.sessions)
      }
    }
  }, [])

  const selectSession = async (id: string) => {
    setActiveSession(id)
    try {
      const r = await fetch(`/api/translations/${id}`)
      const d = await r.json()
      if (d.session) {
        setSessionsState((s) =>
          s.map((x) => (x.id === id ? { ...x, ...d.session } : x))
        )
        setActiveSessionData(d.session)
      }
    } catch {}
  }

  const removeSession = async (id: string) => {
    if (!confirm(t("projects.confirmDeleteSession"))) return
    const res = await fetch(`/api/translations/${id}`, { method: "DELETE" })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error ?? t("common.error"))
      return
    }
    setSessionsState((s) => s.filter((x: any) => x.id !== id))
    if (activeSession === id) {
      setActiveSession(null)
      setActiveSessionData(null)
    }
  }

  const startRename = (s: any) => {
    setRenamingId(s.id)
    setRenameValue(s.name ?? "")
  }
  const saveRename = async (id: string) => {
    const v = renameValue.trim()
    if (!v) return
    const res = await fetch(`/api/translations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rename", name: v }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error ?? t("common.error"))
      return
    }
    setSessionsState((s) => s.map((x) => (x.id === id ? { ...x, name: v } : x)))
    if (activeSessionData?.id === id)
      setActiveSessionData((p: any) => ({ ...p, name: v }))
    setRenamingId(null)
  }

  const dateFmt = locale === "en" ? "en-US" : "pt-BR"
  const sessionLabel = (s: any, idx: number) =>
    s.name || t("projects.sessionDefault", { n: String(idx + 1) })

  const projectSettings = (() => {
    try {
      return project.settings
        ? typeof project.settings === "string"
          ? JSON.parse(project.settings)
          : project.settings
        : null
    } catch {
      return null
    }
  })()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" className="cursor-default gap-1.5">
              <Languages className="size-3" aria-hidden />
              {project.sourceLang} → {project.targetLang}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {t("common.language.source")} → {t("common.language.target")}
          </TooltipContent>
        </Tooltip>
        <Badge variant="muted" className="gap-1.5">
          <Clock className="size-3" aria-hidden />
          <span className="font-mono">
            {project.duration ? Math.round(project.duration / 1000) + "s" : "—"}
          </span>
        </Badge>
        {projectSettings?.model && (
          <Badge variant="soft" className="gap-1.5 font-mono">
            <Cpu className="size-3" aria-hidden />
            {projectSettings.model}
          </Badge>
        )}
        {projectSettings?.profile?.style && (
          <Badge variant="muted" className="gap-1.5">
            <Sparkles className="size-3" aria-hidden />
            {projectSettings.profile.style} · {projectSettings.profile.priority}
          </Badge>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="muted" className="cursor-help gap-1.5 font-normal">
              <Hash className="size-3" aria-hidden />
              {formatApprox(project.subtitleCount * 20, locale === "en" ? "en-US" : "pt-BR")} tokens (input)
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            {t("translation.start.tooltips.estimate")}
          </TooltipContent>
        </Tooltip>
      </div>

      {activeSession && <TranslationProgress sessionId={activeSession} onDone={refresh} />}
      <StartTranslation
        key={activeSessionData?.id ?? "new"}
        projectId={project.id}
        targetLang={project.targetLang}
        sourceLang={project.sourceLang}
        initialSettings={projectSettings}
        activeSession={activeSessionData}
        onStarted={(id) => setActiveSession(id)}
        onSaved={refresh}
      />

      {sessionsState.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="size-4 text-muted-foreground" aria-hidden />
              {t("projects.sessions")}
              <Badge variant="muted" size="sm" className="font-mono">
                {sessionsState.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {sessionsState.map((s: any, idx: number) => {
              const isExpanded = expandedId === s.id
              const isRenaming = renamingId === s.id
              const isActive = activeSession === s.id
              const settings = (() => {
                try {
                  return s.settings ? JSON.parse(s.settings) : null
                } catch {
                  return null
                }
              })()
              const profile = settings?.profile
              const glossary: any[] = settings?.glossary ?? []
              return (
                <div
                  key={s.id}
                  className={
                    "rounded-lg border bg-card transition-colors " +
                    (isActive
                      ? "border-primary/40 ring-1 ring-primary/20"
                      : "hover:border-primary/30")
                  }
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      {isRenaming ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <Input
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveRename(s.id)
                              if (e.key === "Escape") setRenamingId(null)
                            }}
                            placeholder={t("projects.renamePlaceholder")}
                            className="h-7 text-xs"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => saveRename(s.id)}
                            className="h-7 px-2"
                          >
                            <Save aria-hidden />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setRenamingId(null)}
                            className="h-7 px-2"
                          >
                            <X aria-hidden />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => startRename(s)}
                            className="truncate text-left text-sm font-medium hover:text-primary"
                            title={t("projects.rename")}
                          >
                            {sessionLabel(s, idx)}
                          </button>
                          <Badge
                            variant="muted"
                            size="sm"
                            className="font-mono"
                          >
                            #{s.id.slice(0, 6)}
                          </Badge>
                          <StatusBadge
                            status={s.status}
                            size="sm"
                          />
                          <Badge
                            variant="soft"
                            size="sm"
                            className="max-w-[12rem] gap-1 truncate font-mono"
                          >
                            <Cpu className="size-3 shrink-0" aria-hidden />
                            {s.model}
                          </Badge>
                          <span className="hidden items-center gap-1 text-[11px] text-muted-foreground md:inline-flex">
                            <Clock className="size-3" aria-hidden />
                            <span className="font-mono">
                              {new Date(s.createdAt).toLocaleString(dateFmt)}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : s.id)
                        }
                        title={t("projects.sessionConfigs")}
                        aria-label={t("projects.sessionConfigs")}
                      >
                        {isExpanded ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
                      </Button>
                      <Button
                        variant={isActive ? "default" : "outline"}
                        size="sm"
                        onClick={() => selectSession(s.id)}
                      >
                        <Eye aria-hidden /> {t("projects.view")}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t("common.actions")}
                          >
                            <MoreHorizontal aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => startRename(s)}>
                            <Pencil aria-hidden /> {t("projects.rename")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => removeSession(s.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 aria-hidden /> {t("projects.delete")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  {isExpanded && (
                    <div className="space-y-2 border-t bg-muted/30 px-3 py-3 text-xs">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.provider")}
                          </div>
                          <div className="truncate font-medium">
                            {s.providerName ?? s.providerId?.slice(0, 8) ?? "—"}
                          </div>
                        </div>
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.model")}
                          </div>
                          <div className="truncate font-mono font-medium">{s.model}</div>
                        </div>
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.concurrency")}
                          </div>
                          <div className="font-medium">{s.concurrency ?? 4}</div>
                        </div>
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.style")}
                          </div>
                          <div>{profile?.style ?? "—"}</div>
                        </div>
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.priority")}
                          </div>
                          <div>{profile?.priority ?? "—"}</div>
                        </div>
                        <div className="rounded-md border bg-card px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {t("projects.sessionsExpand.prompt")}
                          </div>
                          <div className="font-mono">{s.promptVersion ?? "v1"}</div>
                        </div>
                      </div>
                      {glossary.length > 0 && (
                        <div className="rounded-md border bg-card px-2.5 py-2">
                          <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                            <BookOpen className="size-3" aria-hidden />
                            {t("projects.sessionsExpand.glossary")}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {glossary.map((g: any, i: number) => (
                              <Badge
                                key={i}
                                variant="muted"
                                size="sm"
                                className="font-normal"
                              >
                                {g.sourceTerm} → {g.targetTerm}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {s.settings && (
                        <details>
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            {t("projects.sessionsExpand.json")}
                          </summary>
                          <ScrollArea className="mt-1 max-h-32 rounded-md border bg-card">
                            <pre className="p-2 text-[10px] font-mono">
                              {JSON.stringify(settings, null, 2)}
                            </pre>
                          </ScrollArea>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="size-4 text-muted-foreground" aria-hidden />
            <span className="text-xs font-normal text-muted-foreground">
              — {plural(subs.length, "subtitle")}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <SubtitleEditor projectId={project.id} initial={subs} />
        </CardContent>
      </Card>
    </div>
  )
}
