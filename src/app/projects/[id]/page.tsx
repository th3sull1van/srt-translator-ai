"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  ArrowLeft,
  Download,
  FileDown,
  Trash2,
} from "lucide-react"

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
import { PageHeader } from "@/components/layout/page-header"
import { ProjectClient } from "./ProjectClient"
import { useI18n } from "@/i18n/context"

export default function ProjectPage() {
  const { t } = useI18n()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = params.id
  const [project, setProject] = useState<any | null>(null)
  const [subs, setSubs] = useState<any[] | null>(null)
  const [sessions, setSessions] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    fetch(`/api/projects/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.project) {
          setProject(d.project)
          setSubs(d.subtitles ?? [])
          setSessions(d.sessions ?? [])
        } else setProject(null)
      })
      .catch(() => setProject(null))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-2xl border bg-muted/40" />
        <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
      </div>
    )
  }
  if (!project) {
    return (
      <Card>
        <CardContent className="p-10 text-center text-sm text-muted-foreground">
          {t("projects.notFound")}
        </CardContent>
      </Card>
    )
  }

  const lastSession = sessions?.[sessions.length - 1]

  const handleDelete = async () => {
    const name = project?.name ?? id
    if (!confirm(t("projects.confirmDelete", { name }))) return
    const r = await fetch(`/api/projects/${id}`, { method: "DELETE" })
    if (!r.ok) {
      const d = await r.json().catch(() => ({}))
      toast.error(d.error ?? t("common.error"))
      return
    }
    toast.success(t("common.removed"))
    router.push("/")
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft aria-hidden /> {t("projects.back")}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download aria-hidden /> {t("projects.exportSrt")}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a href={`/api/projects/${id}/export`}>
                  <FileDown aria-hidden /> .srt (UTF-8)
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`/api/projects/${id}/export?bom=1`}>
                  <FileDown aria-hidden /> .srt (UTF-8 BOM)
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 aria-hidden /> {t("common.delete")}
          </Button>
        </div>
      </div>

      <PageHeader
        eyebrow={t("projects.editor")}
        title={project.name}
      />

      <ProjectClient
        project={project}
        subs={subs ?? []}
        lastSession={lastSession}
        sessions={sessions ?? []}
      />
    </div>
  )
}
