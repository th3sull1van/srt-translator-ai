"use client"

import { useCallback, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Info,
  Loader2,
  Upload,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LANGUAGES, TARGET_LANGUAGES } from "@/config/languages"
import { useI18n } from "@/i18n/context"
import { cn } from "@/lib/utils"

type Issue = {
  severity: "fatal" | "recoverable" | "warning"
  message: string
  sequence?: number
  code?: string
  [key: string]: unknown
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

function issueIcon(sev: Issue["severity"]) {
  if (sev === "fatal") return <AlertCircle className="size-3.5 text-destructive" aria-hidden />
  if (sev === "warning") return <AlertTriangle className="size-3.5 text-warning" aria-hidden />
  return <Info className="size-3.5 text-muted-foreground" aria-hidden />
}

export function ImportDropzone({
  onImported,
}: {
  onImported?: (id: string) => void
}) {
  const { t } = useI18n()
  const issueText = (it: Issue) => {
    if (it.code) {
      const vars: Record<string, string | number> = {}
      for (const k of ["ts", "block", "index", "sequence"]) {
        if (it[k] != null && (typeof it[k] === "string" || typeof it[k] === "number"))
          vars[k] = it[k] as string | number
      }
      const localized = t(`parse.${it.code}`, vars)
      if (localized !== `parse.${it.code}`) return localized
    }
    return it.message
  }
  const [file, setFile] = useState<File | null>(null)
  const [content, setContent] = useState<string>("")
  const [sourceLang, setSourceLang] = useState("auto")
  const [targetLang, setTargetLang] = useState("pt-BR")
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])

  const handleFile = useCallback(
    async (f: File) => {
      setFile(f)
      setError(null)
      setIssues([])
      const text = await f.text()
      setContent(text)
      try {
        const res = await fetch("/api/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text }),
        })
        const data = await res.json()
        if (data.issues) setIssues(data.issues)
        if (data.hasFatal) setError(t("importDropzone.fatal"))
      } catch {
        /* noop */
      }
    },
    [t]
  )

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const importNow = async () => {
    if (!content) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/projects/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file?.name.replace(/\.srt$/i, ""),
          filename: file?.name ?? "upload.srt",
          content,
          sourceLang,
          targetLang,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(
          data.error +
            (data.issues ? " — " + data.issues.map((i: Issue) => issueText(i)).join("; ") : "")
        )
        setIssues(data.issues ?? [])
        return
      }
      onImported?.(data.projectId)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all",
            dragOver
              ? "border-primary bg-primary/[0.06] shadow-sm"
              : "border-border hover:border-primary/40 hover:bg-muted/30"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "grid size-12 place-items-center rounded-xl bg-primary/10 text-primary transition-transform",
              dragOver && "scale-110"
            )}
          >
            <FileUp className="size-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("importDropzone.drag")}</p>
            <p className="mx-auto max-w-md text-xs text-muted-foreground">
              {t("importDropzone.hint")}
            </p>
          </div>
          <label>
            <span className="sr-only">{t("common.chooseFile")}</span>
            <input
              type="file"
              accept=".srt,text/plain"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />
            <span
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-colors",
                "hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Upload className="size-3.5" aria-hidden />
              {t("common.chooseFile")}
            </span>
          </label>
          {file && (
            <div className="mt-1 flex items-center gap-2 rounded-md border bg-card/60 px-3 py-1.5 text-xs shadow-xs backdrop-blur-sm">
              <span className="font-medium">{file.name}</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-mono text-muted-foreground">
                {formatBytes(file.size)}
              </span>
              <span className="text-muted-foreground">·</span>
              {issues.length ? (
                <span className="inline-flex items-center gap-1 text-warning">
                  <AlertTriangle className="size-3" aria-hidden />
                  {issues.length} {t("common.warnings")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-success">
                  <CheckCircle2 className="size-3" aria-hidden />
                  {t("common.ready")}
                </span>
              )}
            </div>
          )}
        </div>

        {content && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("common.language.source")}</Label>
              <Select value={sourceLang} onValueChange={setSourceLang}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {t(l.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("common.language.targetRequired")}</Label>
              <Select value={targetLang} onValueChange={setTargetLang}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TARGET_LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {t(l.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {issues.length > 0 && (
          <ScrollArea className="max-h-40 rounded-lg border bg-muted/30 p-2">
            <ul className="space-y-1 text-xs">
              {issues.map((it, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-md px-2 py-1 hover:bg-muted/60"
                >
                  <span className="mt-0.5">{issueIcon(it.severity)}</span>
                  <span className="flex-1 leading-relaxed">
                    <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                      {it.severity}
                      {it.sequence ? ` #${it.sequence}` : ""}
                    </span>
                    <span className="ml-2">{issueText(it)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="text-pretty">{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            onClick={importNow}
            disabled={!content || loading}
            size="sm"
            className="min-w-32"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                {t("importDropzone.importing")}
              </>
            ) : (
              <>
                <Upload aria-hidden />
                {t("importDropzone.import")}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
