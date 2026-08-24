"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  ExternalLink,
  FileText,
  Film,
  Languages,
  MoreHorizontal,
  Settings2,
  Trash2,
} from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { ImportSection } from "@/components/projects/ImportSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/context";
import { formatDuration } from "@/lib/format";

type Project = {
  id: string;
  name: string;
  sourceFilename: string;
  sourceLang: string;
  targetLang: string;
  subtitleCount: number;
  duration: number;
  createdAt: string;
};

function ProjectCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-3/4" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-3 w-1/2" />
      </CardContent>
    </Card>
  );
}

function EmptyProjects({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-14 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
        <Film className="size-5" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-muted-foreground text-pretty">
        {message}
      </p>
    </div>
  );
}

function ProjectCard({
  project,
  onDelete,
}: {
  project: Project;
  onDelete: (e: React.MouseEvent, p: Project) => void;
}) {
  const { t, locale } = useI18n();
  const dateFmt = locale === "en" ? "en-US" : "pt-BR";
  return (
    <Card className="group relative overflow-hidden transition-all hover:border-primary/40 hover:shadow-md">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
      />
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="line-clamp-1 text-base">
              <Link
                href={`/projects/${project.id}`}
                className="transition-colors hover:text-primary"
              >
                {project.name}
              </Link>
            </CardTitle>
            <CardDescription className="mt-1 line-clamp-1 text-xs">
              {project.sourceFilename}
            </CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("common.actions")}
                className="relative z-20 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
              >
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/projects/${project.id}`}>
                  <ExternalLink aria-hidden /> {t("common.open")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => onDelete(e, project)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 aria-hidden /> {t("common.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge variant="muted" className="gap-1.5">
            <Languages className="size-3" aria-hidden />
            {project.sourceLang} → {project.targetLang}
          </Badge>
          <Badge variant="muted" className="gap-1.5">
            <FileText className="size-3" aria-hidden />
            {project.subtitleCount}
          </Badge>
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="font-mono">{formatDuration(project.duration)}</span>
          <span className="font-mono">
            {new Date(project.createdAt).toLocaleString(dateFmt)}
          </span>
        </div>
      </CardContent>
      <Link
        href={`/projects/${project.id}`}
        aria-label={project.name}
        className="absolute inset-0 z-10"
      />
    </Card>
  );
}

export default function Home() {
  const { t, plural, locale } = useI18n();
  const router = useRouter();
  const [list, setList] = useState<Project[] | null>(null);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setList(Array.isArray(d) ? d : []))
      .catch(() => setList([]));
  }, []);

  const removeProject = async (e: React.MouseEvent, p: Project) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(t("projects.confirmDelete", { name: p.name }))) return;
    const r = await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      toast.error(d.error ?? t("common.error"));
      return
    }
    setList((l) => (l ?? []).filter((x) => x.id !== p.id));
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("home.title")}
        description={t("home.description")}
        actions={
          <Button asChild variant="outline" size="sm" className="w-fit">
            <Link href="/settings">
              <Settings2 aria-hidden /> {t("home.configureProviders")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />

      <section>
        <h2 className="mb-4 text-sm font-medium text-muted-foreground">
          {t("home.sections.import")}
        </h2>
        <ImportSection onImported={(id) => router.push(`/projects/${id}`)} />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">
            {t("home.sections.recent")}
          </h2>
          {list && list.length > 0 && (
            <p className="text-xs text-muted-foreground/70">
              {plural(list.length, "project")}
            </p>
          )}
        </div>
        {list === null ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ProjectCardSkeleton />
            <ProjectCardSkeleton />
            <ProjectCardSkeleton />
          </div>
        ) : list.length === 0 ? (
          <EmptyProjects message={t("home.noProjects")} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <ProjectCard key={p.id} project={p} onDelete={removeProject} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
