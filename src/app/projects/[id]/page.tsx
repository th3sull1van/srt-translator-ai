"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProjectClient } from "./ProjectClient";
import { formatDuration } from "@/lib/format";
import { useI18n } from "@/i18n/context";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export default function ProjectPage(){
  const { t, locale } = useI18n();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [project, setProject] = useState<any | null>(null);
  const [subs, setSubs] = useState<any[] | null>(null);
  const [sessions, setSessions] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    if (!id) return;
    fetch(`/api/projects/${id}`).then(r=>r.json()).then(d=>{
      if(d.project){ setProject(d.project); setSubs(d.subtitles ?? []); setSessions(d.sessions ?? []); }
      else setProject(null);
    }).catch(()=> setProject(null)).finally(()=> setLoading(false));
  },[id]);

  if(loading) return <div className="text-sm text-muted-foreground">{t("common.loading")}</div>;
  if(!project) return <div className="text-sm text-muted-foreground">{t("projects.notFound")}</div>;

  const lastSession = sessions?.[sessions.length-1];
  return <div>
    <div className="mb-4 flex gap-2 flex-wrap">
      <Link href="/"><Button variant="outline" size="sm">{t("projects.back")}</Button></Link>
      <a href={`/api/projects/${id}/export`}><Button variant="outline" size="sm">{t("projects.exportSrt")}</Button></a>
      <a href={`/api/projects/${id}/export?bom=1`}><Button variant="outline" size="sm">{t("projects.exportBOM")}</Button></a>
      <Button variant="outline" size="sm" onClick={async()=>{
        const name = project?.name ?? id;
        const msg = locale==="en" ? `Delete project "${name}"? All subtitles and sessions will be removed.` : `Excluir projeto "${name}"? Todas as legendas e sessões serão removidas.`;
        if(!confirm(msg)) return;
        const r=await fetch(`/api/projects/${id}`, { method:"DELETE" });
        if(!r.ok){ const d=await r.json().catch(()=>({})); alert(d.error ?? t("common.error")); return; }
        router.push("/");
      }} className="ml-auto gap-1.5 border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground"><Trash2 className="h-3.5 w-3.5" aria-hidden />{t("common.delete")}</Button>
    </div>
    <PageHeader title={project.name} description={`${project.sourceFilename} • ${project.sourceLang} → ${project.targetLang} • ${project.subtitleCount} legendas • duração ${formatDuration(project.duration)}`} />
    <ProjectClient project={project} subs={subs ?? []} lastSession={lastSession} sessions={sessions ?? []} />
  </div>;
}