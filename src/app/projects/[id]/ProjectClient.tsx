"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SubtitleEditor } from "@/components/subtitles/Editor";
import { StartTranslation } from "@/components/translation/StartTranslation";
import { TranslationProgress } from "@/components/translation/TranslationProgress";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, InfoBadge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { StatusBadge } from "@/lib/status";
import { useI18n } from "@/i18n/context";
import { Clock, Languages, Layers, Cpu, Sparkles, BookOpen, Eye, Pencil, Trash2, ChevronDown, ChevronUp } from "lucide-react";

export function ProjectClient({ project, subs: initialSubs, lastSession, sessions }: any){
  const { t, locale } = useI18n();
  const [activeSession, setActiveSession]=useState<string|null>(lastSession?.id ?? null);
  const [activeSessionData, setActiveSessionData]=useState<any | null>(lastSession ?? null);
  const [subs, setSubs]=useState(initialSubs);
  const [sessionsState, setSessionsState]=useState<any[]>(sessions ?? []);
  const [renamingId, setRenamingId]=useState<string|null>(null);
  const [renameValue, setRenameValue]=useState("");
  const [expandedId, setExpandedId]=useState<string|null>(null);
  // Keep a ref to avoid stale closure in refresh
  const projectIdRef = useRef(project.id);
  useEffect(()=>{ projectIdRef.current = project.id; }, [project.id]);
  // Sync from server only when ids/length actually changed (avoids loop from new array refs)
  const sessionsKey = (sessions ?? []).map((s:any)=> s.id + ":" + s.updatedAt).join("|");
  const lastKeyRef = useRef<string | null>(null);
  useEffect(()=>{
    if (sessionsKey === lastKeyRef.current) return;
    lastKeyRef.current = sessionsKey;
    setSessionsState(sessions ?? []);
  }, [sessionsKey]);
  useEffect(()=>{
    if (activeSession) {
      const found = sessionsState.find((s:any)=> s.id===activeSession);
      // Only update if actually different object (compare by updatedAt)
      const cur = found ?? lastSession ?? null;
      setActiveSessionData((prev:any)=> {
        if (!prev && !cur) return prev;
        if (prev?.id !== cur?.id || prev?.updatedAt !== cur?.updatedAt || prev?.name !== cur?.name || prev?.status !== cur?.status) return cur;
        return prev;
      });
    } else {
      setActiveSessionData((prev:any)=> prev ? null : prev);
    }
  }, [activeSession, sessionsState, lastSession]);

  const refresh=useCallback(async()=>{
    const res=await fetch(`/api/projects/${projectIdRef.current}`);
    const data=await res.json();
    if(data.subtitles) {
      // Shallow compare by length + first/last id to avoid needless setState
      setSubs((prev:any[])=>{
        if (prev.length === data.subtitles.length && prev[0]?.id === data.subtitles[0]?.id && prev[prev.length-1]?.id === data.subtitles[data.subtitles.length-1]?.id) {
          // Still need to check translated status — compare a sample
          const dirty = data.subtitles.some((s:any,i:number)=> s.translatedText !== prev[i]?.translatedText || s.status !== prev[i]?.status);
          if (!dirty) return prev;
        }
        return data.subtitles;
      });
    }
    if(data.sessions) {
      const nextKey = (data.sessions as any[]).map((s:any)=> s.id + ":" + s.updatedAt).join("|");
      if (nextKey !== lastKeyRef.current) {
        lastKeyRef.current = nextKey;
        setSessionsState(data.sessions);
      }
    }
  },[]);
  const selectSession=async(id:string)=>{
    setActiveSession(id);
    // Fetch full session to ensure fresh settings
    try {
      const r=await fetch(`/api/translations/${id}`);
      const d=await r.json();
      if(d.session) {
        setSessionsState(s=> s.map(x=> x.id===id ? { ...x, ...d.session } : x));
        setActiveSessionData(d.session);
      }
    } catch {}
  };
  const removeSession=async(id:string)=>{
    if(!confirm(t("projects.confirmDeleteSession"))) return;
    const res=await fetch(`/api/translations/${id}`, { method:"DELETE" });
    const data=await res.json().catch(()=>({}));
    if(!res.ok) { alert(data.error ?? t("common.error")); return; }
    setSessionsState(s=> s.filter((x:any)=> x.id!==id));
    if(activeSession===id) { setActiveSession(null); setActiveSessionData(null); }
  };
  const startRename=(s:any)=>{
    setRenamingId(s.id);
    setRenameValue(s.name ?? "");
  };
  const saveRename=async(id:string)=>{
    const v = renameValue.trim();
    if (!v) return;
    const res=await fetch(`/api/translations/${id}`, { method:"PATCH", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ action:"rename", name: v }) });
    const data=await res.json().catch(()=>({}));
    if(!res.ok){ alert(data.error ?? t("common.error")); return; }
    setSessionsState(s=> s.map(x=> x.id===id ? { ...x, name: v } : x));
    if(activeSessionData?.id===id) setActiveSessionData((p:any)=> ({ ...p, name: v }));
    setRenamingId(null);
  };
  const dateFmt = locale === "en" ? "en-US" : "pt-BR";
  const sessionLabel=(s:any, idx:number)=> s.name || t("projects.sessionDefault", { n: String(idx+1) });

  const projectSettings = (()=>{ try{ return project.settings ? (typeof project.settings==="string" ? JSON.parse(project.settings) : project.settings) : null; } catch{ return null; } })();

  return <div className="space-y-6">
    <div className="flex flex-wrap gap-2">
      <Tooltip content={t("common.language.target") + ": " + project.sourceLang + " → " + project.targetLang}><span className="inline-flex"><InfoBadge icon={Languages} label={project.sourceLang + " → " + project.targetLang} value={String(project.subtitleCount) + " " + (t("editor.count").split("•")[0].includes("legendas") ? "legendas" : "subtitles")} /></span></Tooltip>
      <Tooltip content={t("projects.duration")}><span className="inline-flex"><InfoBadge icon={Clock} label={t("projects.duration")} value={project.duration ? Math.round(project.duration/1000) + "s" : "—"} /></span></Tooltip>
      {projectSettings?.model && <Badge variant="secondary" className="gap-1.5"><Cpu className="h-3 w-3" aria-hidden />{projectSettings.model}</Badge>}
      {projectSettings?.profile?.style && <Badge variant="outline" className="gap-1.5"><Sparkles className="h-3 w-3" aria-hidden />{projectSettings.profile.style} • {projectSettings.profile.priority}</Badge>}
    </div>

    {activeSession && <TranslationProgress sessionId={activeSession} onDone={refresh} />}
    <StartTranslation
      key={activeSessionData?.id ?? "new"}
      projectId={project.id}
      targetLang={project.targetLang}
      sourceLang={project.sourceLang}
      subtitleCount={project.subtitleCount}
      initialSettings={projectSettings}
      activeSession={activeSessionData}
      onStarted={(id)=> setActiveSession(id)}
      onSaved={refresh}
    />

    {sessionsState.length>0 && <Card>
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Layers className="h-4 w-4 text-muted-foreground" aria-hidden />
        {t("projects.sessions")} <span className="rounded-full bg-primary text-primary-foreground px-2 py-0.5 text-xs font-mono font-bold">{sessionsState.length}</span>
      </h3>
      <div className="mt-3 space-y-2 text-xs">
        {sessionsState.map((s:any, idx:number)=> {
          const isExpanded = expandedId===s.id;
          const isRenaming = renamingId===s.id;
          const isActive = activeSession===s.id;
          const settings = (()=>{ try{ return s.settings ? JSON.parse(s.settings) : null; } catch{ return null; } })();
          const profile = settings?.profile;
          const glossary: any[] = settings?.glossary ?? [];
          return <div key={s.id} className={"rounded-xl border bg-card overflow-hidden transition-all " + (isActive ? "ring-1 ring-primary/30 border-primary/30" : "hover:border-primary/20 hover:shadow-sm")}>
            <div className="flex items-center justify-between pl-4 pr-6 py-3 gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-nowrap items-center gap-1.5 min-w-0 overflow-hidden">
                  {isRenaming ? (
                    <span className="flex items-center gap-1.5 flex-1 min-w-32">
                      <Input value={renameValue} onChange={e=>setRenameValue(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter") saveRename(s.id); if(e.key==="Escape") setRenamingId(null); }} placeholder={t("projects.renamePlaceholder")} className="h-7 text-xs" autoFocus />
                      <Button size="sm" onClick={()=>saveRename(s.id)} className="h-7 rounded-full px-3">{t("common.save")}</Button>
                      <Button variant="ghost" size="sm" onClick={()=>setRenamingId(null)} className="h-7 rounded-full">{t("common.cancel")}</Button>
                    </span>
                  ) : (
                    <>
                      <button onClick={()=>startRename(s)} className="font-medium text-sm hover:text-primary transition-colors text-left truncate shrink min-w-0" title={t("projects.rename")}>{sessionLabel(s, idx)}</button>
                      <span className="inline-flex items-center gap-1 rounded-full border bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground shrink-0">#{s.id.slice(0,6)}</span>
                      <StatusBadge status={s.status} className="text-[10px] shrink-0" />
                      <Badge variant="secondary" className="text-[11px] font-normal gap-1 shrink-0 max-w-[12rem] truncate"><Cpu className="h-3 w-3 shrink-0" aria-hidden /><span className="truncate">{s.model}</span></Badge>
                      <Badge variant="outline" className="text-[11px] font-normal gap-1 shrink-0 whitespace-nowrap"><Languages className="h-3 w-3 shrink-0" aria-hidden />{s.sourceLang} → {s.targetLang}</Badge>
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 shrink-0 whitespace-nowrap"><Clock className="h-3 w-3 shrink-0" aria-hidden />{new Date(s.createdAt).toLocaleString(dateFmt)}</span>
                    </>
                  )}
                </div>
              </div>
              <span className="flex gap-1.5 shrink-0 items-center ml-2">
                <Button variant="ghost" size="sm" onClick={()=>setExpandedId(isExpanded?null:s.id)} className="rounded-full h-7 w-7 p-0" title={t("projects.sessionConfigs")}>{isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}</Button>
                <Button variant={isActive ? "default" : "outline"} size="sm" onClick={()=>selectSession(s.id)} className="rounded-full h-7 px-3 gap-1"><Eye className="h-3 w-3" aria-hidden />{t("projects.view")}</Button>
                {!isRenaming && <Button variant="ghost" size="sm" onClick={()=>startRename(s)} className="rounded-full h-7 w-7 p-0" title={t("projects.rename")}><Pencil className="h-3.5 w-3.5" /></Button>}
                <Button variant="ghost" size="sm" onClick={()=>removeSession(s.id)} className="rounded-full h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10" title={t("projects.delete")}><Trash2 className="h-3.5 w-3.5" /></Button>
              </span>
            </div>
            {isExpanded && <div className="border-t bg-muted/20 px-3 py-3 space-y-2 text-[11px] leading-relaxed">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground flex items-center gap-1 text-[10px] uppercase tracking-wide">Provider <Tooltip content="Provider OpenAI-compatible usado nesta sessão"><span className="inline-flex cursor-help text-muted-foreground/60">ⓘ</span></Tooltip></span><span className="font-medium truncate">{s.providerName ?? s.providerId?.slice(0,8) ?? "—"}</span></div>
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Modelo</span><span className="font-medium">{s.model}</span></div>
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Concorrência</span><span className="font-medium">{s.concurrency ?? 4}</span></div>
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Estilo</span>{profile?.style ?? "—"}</div>
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Prioridade</span>{profile?.priority ?? "—"}</div>
                <div className="rounded-lg border bg-card px-2.5 py-1.5"><span className="text-muted-foreground block text-[10px] uppercase tracking-wide">Prompt</span>{s.promptVersion ?? "v1"}</div>
              </div>
              {glossary.length>0 && <div className="rounded-lg border bg-card px-2.5 py-2"><span className="text-muted-foreground flex items-center gap-1 mb-1"><BookOpen className="h-3 w-3" aria-hidden />Glossário</span><span className="flex flex-wrap gap-1">{glossary.map((g:any,i:number)=><Badge key={i} variant="secondary" className="text-[11px] font-normal">{g.sourceTerm} → {g.targetTerm}</Badge>)}</span></div>}
              {s.settings && <details className="mt-1"><summary className="cursor-pointer text-muted-foreground hover:text-foreground">JSON</summary><pre className="mt-1 max-h-32 overflow-auto rounded-lg border bg-card p-2 text-[10px] font-mono">{JSON.stringify(settings, null, 2)}</pre></details>}
            </div>}
          </div>;
        })}
      </div>
    </Card>}
    <Card>
      <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden />{t("projects.editor")} <span className="text-xs font-normal text-muted-foreground">— {subs.length} {t("editor.count").split("•")[0].includes("legendas") ? "legendas" : "subtitles"}</span></h3>
      <SubtitleEditor projectId={project.id} initial={subs} />
    </Card>
  </div>;
}