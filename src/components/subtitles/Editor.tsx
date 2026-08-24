"use client"

import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import {
  ChevronDown,
  ChevronUp,
  Redo2,
  Replace,
  ReplaceAll,
  Save,
  Search,
  Undo2,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/i18n/context"
import { formatTimecode } from "@/lib/srt/time"
import { StatusBadge } from "@/lib/status"
import { cn } from "@/lib/utils"

type Sub = {
  id: string
  sequence: number
  startTime: number
  endTime: number
  rawText: string
  translatedText: string | null
  status: string
  metadata: string | null
}

const FILTERS = [
  { value: "all", key: "editor.filter.all" },
  { value: "translated", key: "editor.filter.translated" },
  { value: "pending", key: "editor.filter.pending" },
  { value: "edited", key: "editor.filter.edited" },
  { value: "failed", key: "editor.filter.failed" },
] as const

type Filter = (typeof FILTERS)[number]["value"]

export function SubtitleEditor({
  projectId,
  initial,
}: {
  projectId: string
  initial: Sub[]
}) {
  const { t } = useI18n()
  const [subs, setSubs] = useState<Sub[]>(initial)
  const [query, setQuery] = useState("")
  const [scope, setScope] = useState<"both" | "original" | "translation">(
    "both"
  )
  const [filter, setFilter] = useState<Filter>("all")
  const [selected, setSelected] = useState<string | null>(null)
  const [history, setHistory] = useState<Sub[][]>([])
  const [future, setFuture] = useState<Sub[][]>([])
  const [replaceFrom, setReplaceFrom] = useState("")
  const [replaceTo, setReplaceTo] = useState("")
  const [replaceOpen, setReplaceOpen] = useState(false)

  useEffect(() => setSubs(initial), [initial])

  const pushHistory = (next: Sub[]) => {
    setHistory((h) => [...h.slice(-20), subs])
    setFuture([])
    setSubs(next)
  }

  const undo = () => {
    if (!history.length) return
    const prev = history[history.length - 1]
    setFuture((f) => [subs, ...f])
    setHistory((h) => h.slice(0, -1))
    setSubs(prev)
  }
  const redo = () => {
    if (!future.length) return
    const nxt = future[0]
    setHistory((h) => [...h, subs])
    setFuture((f) => f.slice(1))
    setSubs(nxt)
  }

  const filtered = useMemo(() => {
    return subs.filter((s) => {
      if (filter === "pending" && s.status !== "PENDING") return false
      if (filter === "failed" && s.status !== "FAILED") return false
      if (filter === "edited" && s.status !== "EDITED") return false
      if (filter === "translated" && !s.translatedText) return false
      if (!query) return true
      const q = query.toLowerCase()
      const inOrig = s.rawText.toLowerCase().includes(q)
      const inTrans = (s.translatedText ?? "").toLowerCase().includes(q)
      if (scope === "original") return inOrig
      if (scope === "translation") return inTrans
      return inOrig || inTrans
    })
  }, [subs, query, scope, filter])

  const doReplace = (all: boolean) => {
    if (!replaceFrom) return
    if (all) {
      const next = subs.map((s) => {
        const target = s.translatedText ?? ""
        if (!target.includes(replaceFrom)) return s
        return {
          ...s,
          translatedText: target.split(replaceFrom).join(replaceTo),
          status: "EDITED" as const,
        }
      })
      pushHistory(next)
      toast.success(t("editor.replaceApplied"))
    } else {
      const idx = subs.findIndex((s) => s.id === selected)
      if (idx < 0) return
      const copy = [...subs]
      const tt = copy[idx].translatedText ?? ""
      copy[idx] = {
        ...copy[idx],
        translatedText: tt.split(replaceFrom).join(replaceTo),
        status: "EDITED",
      }
      pushHistory(copy)
    }
  }

  const save = async () => {
    const updates = subs
      .filter(
        (s, i) =>
          s.translatedText !== initial[i]?.translatedText ||
          s.status !== initial[i]?.status
      )
      .map((s) => ({ id: s.id, translatedText: s.translatedText ?? "" }))
    if (!updates.length) {
      toast.info(t("editor.nothingToSave"))
      return
    }
    const res = await fetch(`/api/projects/${projectId}/subtitles`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updates }),
    })
    if (!res.ok) {
      toast.error(t("editor.saveFailed"))
    } else {
      toast.success(t("common.saved"))
    }
  }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault()
      save()
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "z" &&
      !e.shiftKey
    ) {
      e.preventDefault()
      undo()
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "z" &&
      e.shiftKey
    ) {
      e.preventDefault()
      redo()
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault()
      ;(document.getElementById("editor-search-input") as HTMLInputElement)?.focus()
    }
  }

  const counts = useMemo(() => {
    const c = { all: subs.length, translated: 0, pending: 0, edited: 0, failed: 0 }
    for (const s of subs) {
      if (s.translatedText) c.translated++
      if (s.status === "PENDING") c.pending++
      if (s.status === "EDITED") c.edited++
      if (s.status === "FAILED") c.failed++
    }
    return c
  }, [subs])

  return (
    <div onKeyDown={onKey} tabIndex={0} className="space-y-3 outline-none">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2.5 shadow-xs">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="editor-search-input"
            placeholder={t("editor.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <Select value={scope} onValueChange={(v) => setScope(v as any)}>
          <SelectTrigger size="sm" className="h-8 w-32 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="both">{t("editor.scope.both")}</SelectItem>
            <SelectItem value="original">{t("editor.scope.original")}</SelectItem>
            <SelectItem value="translation">{t("editor.scope.translation")}</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={undo}
            disabled={!history.length}
            title={`${t("editor.undo")} (Ctrl+Z)`}
            aria-label={t("editor.undo")}
          >
            <Undo2 aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={redo}
            disabled={!future.length}
            title={`${t("editor.redo")} (Ctrl+Shift+Z)`}
            aria-label={t("editor.redo")}
          >
            <Redo2 aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setReplaceOpen((v) => !v)}
            title={t("editor.replaceTitle")}
            aria-label={t("editor.replaceTitle")}
            className={cn(replaceOpen && "bg-accent text-accent-foreground")}
          >
            <Replace aria-hidden />
          </Button>
          <Button onClick={save} size="sm">
            <Save aria-hidden />
            {t("editor.save")}
          </Button>
        </div>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        className="w-full"
      >
        <TabsList>
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value} className="gap-1.5">
              {t(f.key)}
              <Badge
                variant="muted"
                size="sm"
                className="px-1 font-mono text-[10px]"
              >
                {counts[f.value]}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {replaceOpen && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2.5">
          <Input
            value={replaceFrom}
            onChange={(e) => setReplaceFrom(e.target.value)}
            placeholder={t("editor.replaceFind")}
            className="h-8 w-40 font-mono text-xs"
          />
          <span className="text-muted-foreground text-xs">→</span>
          <Input
            value={replaceTo}
            onChange={(e) => setReplaceTo(e.target.value)}
            placeholder={t("editor.replaceWith")}
            className="h-8 w-40 font-mono text-xs"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => doReplace(false)}
            disabled={!selected}
          >
            <Replace aria-hidden /> {t("editor.replace")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => doReplace(true)}>
            <ReplaceAll aria-hidden /> {t("editor.replaceAll")}
          </Button>
          <span className="ml-auto text-[11px] text-muted-foreground hidden sm:inline">
            {t("editor.shortcuts")}
          </span>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border bg-card shadow-xs">
        <div className="grid grid-cols-[7rem_1fr_1fr] border-b bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <div>{t("editor.cols.time")}</div>
          <div>{t("editor.cols.original")}</div>
          <div>{t("editor.cols.translation")}</div>
        </div>
        <ScrollArea className="h-[60vh]">
          <div className="divide-y">
            {filtered.map((s) => {
              const isSel = selected === s.id
              return (
                <div
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  className={cn(
                    "grid cursor-pointer grid-cols-[7rem_1fr_1fr] gap-3 px-3 py-2.5 text-sm transition-colors",
                    isSel
                      ? "bg-primary/[0.06] ring-1 ring-inset ring-primary/20"
                      : "hover:bg-muted/40"
                  )}
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-mono font-semibold tracking-tight">
                      #{s.sequence}
                    </div>
                    <div className="font-mono text-[10px] leading-tight text-muted-foreground">
                      {formatTimecode(s.startTime)}
                      <br />→ {formatTimecode(s.endTime)}
                    </div>
                    <StatusBadge
                      status={s.status}
                      className="text-[10px]"
                    />
                  </div>
                  <div className="min-h-10 whitespace-pre-wrap break-words rounded-md border bg-card/50 p-2 text-xs leading-relaxed">
                    {s.rawText || (
                      <span className="text-muted-foreground italic">—</span>
                    )}
                  </div>
                  <div>
                    <textarea
                      value={s.translatedText ?? ""}
                      onChange={(e) => {
                        const v = e.target.value
                        setSubs((prev) =>
                          prev.map((x) =>
                            x.id === s.id
                              ? { ...x, translatedText: v, status: "EDITED" }
                              : x
                          )
                        )
                      }}
                      onFocus={() => setSelected(s.id)}
                      rows={Math.max(2, s.rawText.split("\n").length)}
                      className={cn(
                        "w-full rounded-md border bg-background px-2.5 py-2 text-xs leading-relaxed shadow-xs transition-colors",
                        "placeholder:text-muted-foreground/60",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-ring"
                      )}
                      placeholder={t("editor.placeholder")}
                    />
                  </div>
                </div>
              )
            })}
            {filtered.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <span className="font-mono text-xs">∅</span>
                {t("editor.empty")}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
      <p className="text-xs text-muted-foreground">
        {t("editor.count", {
          filtered: String(filtered.length),
          total: String(subs.length),
        })}
      </p>
    </div>
  )
}
