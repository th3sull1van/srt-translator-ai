"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/PageHeader";
import { ImportSection } from "@/components/projects/ImportSection";
import { formatDuration } from "@/lib/format";
import { Stack, Grid, Box } from "@/components/ds";
import { useI18n } from "@/i18n/context";
import { Trash2 } from "lucide-react";

type Project = { id:string; name:string; sourceFilename:string; sourceLang:string; targetLang:string; subtitleCount:number; duration:number; createdAt:string; };

export default function Home(){
  const { t, locale } = useI18n();
  const [list, setList] = useState<Project[] | null>(null);
  const removeProject=async(e: React.MouseEvent, id:string, name:string)=>{
    e.preventDefault(); e.stopPropagation();
    const label = locale==="en" ? `Delete project "${name}"? All subtitles and sessions will be removed.` : `Excluir projeto "${name}"? Todas as legendas e sessões serão removidas.`;
    if(!confirm(label)) return;
    const r=await fetch(`/api/projects/${id}`, { method:"DELETE" });
    if(!r.ok){ const d=await r.json().catch(()=>({})); alert(d.error ?? t("common.error")); return; }
    setList(l=> (l ?? []).filter(p=> p.id!==id));
  };
  useEffect(()=>{ fetch("/api/projects").then(r=>r.json()).then(d=> setList(Array.isArray(d)?d:[])).catch(()=>setList([])); },[]);
  return <Stack gap="lg">
    <Box variant="default" className="rounded-2xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6 sm:p-8">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("home.title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground leading-relaxed">{t("home.description")}</p>
      <Link href="/settings" className="mt-4 inline-flex"><Button variant="outline" className="shadow-sm">{t("home.configureProviders")}</Button></Link>
    </Box>
    <Box className="mb-8">
      <ImportSection />
    </Box>
    {list===null ? <Card><p className="text-sm text-muted-foreground">{t("common.loading")}</p></Card> :
      list.length===0 ? <Card className="border-dashed"><p className="text-sm text-muted-foreground text-center py-2">{t("home.noProjects")}</p></Card> :
      <Grid cols={1} colsSm={2} colsLg={3} gap="md">
        {list.map((p:any)=> <div key={p.id} className="relative group">
          <Link href={`/projects/${p.id}`}><Card className="h-full hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5 transition-all">
            <CardHeader>
              <CardTitle className="text-sm group-hover:text-primary transition-colors line-clamp-1 pr-6">{p.name}</CardTitle>
              <CardDescription className="text-xs line-clamp-1">{p.sourceFilename} • {p.sourceLang} → {p.targetLang} • {p.subtitleCount} legendas • {formatDuration(p.duration)}</CardDescription>
            </CardHeader>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
              {new Date(p.createdAt).toLocaleString(locale === "en" ? "en-US" : "pt-BR")}
            </div>
          </Card></Link>
          <Button variant="ghost" size="sm" onClick={(e)=>removeProject(e, p.id, p.name)} className="absolute right-2 top-2 h-7 w-7 p-0 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-opacity" title={t("common.delete")} aria-label={t("common.delete")}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>)}
      </Grid>
    }
  </Stack>;
}
