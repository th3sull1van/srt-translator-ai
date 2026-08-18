"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatApprox } from "@/lib/tokens/estimate";
import { useI18n } from "@/i18n/context";
import { Hash, Layers, Clock3, Info, Save, Languages, List, Upload, Check } from "lucide-react";
import { StatusBadge } from "@/lib/status";
import { Tooltip } from "@/components/ui/tooltip";

type Props = {
  projectId: string;
  targetLang: string;
  sourceLang: string;
  subtitleCount: number;
  initialSettings?: any;
  activeSession?: any | null;
  onStarted: (id:string)=>void;
  onSaved?: ()=>void;
};

export function StartTranslation({ projectId, targetLang, sourceLang, subtitleCount, initialSettings, activeSession, onStarted, onSaved }: Props){
  const { t } = useI18n();
  const [providers, setProviders]=useState<any[]>([]);
  const [providerId, setProviderId]=useState(initialSettings?.providerId ?? "");
  const [model, setModel]=useState(initialSettings?.model ?? "");
  const [models, setModels]=useState<string[]>([]);
  const [profile, setProfile]=useState({ style: initialSettings?.profile?.style ?? "Equilibrado", priority: initialSettings?.profile?.priority ?? "Equilíbrio" });
  const [concurrency, setConcurrency]=useState(initialSettings?.concurrency ?? 4);
  const [glossaryText, setGlossaryText]=useState(
    initialSettings?.glossary?.length ? initialSettings.glossary.map((g:any)=> `${g.sourceTerm} → ${g.targetTerm}`).join("\n") : ""
  );
  const [loadingModels, setLoadingModels]=useState(false);
  const [starting, setStarting]=useState(false);
  const [saving, setSaving]=useState(false);
  const [estimate, setEstimate]=useState<string>("");

  // When user clicks Ver on a session, load its config into the form
  useEffect(()=>{
    if (!activeSession) return;
    try {
      const s = activeSession.settings ? (typeof activeSession.settings === "string" ? JSON.parse(activeSession.settings) : activeSession.settings) : null;
      if (activeSession.providerId) setProviderId(activeSession.providerId);
      if (activeSession.model) setModel(activeSession.model);
      if (s?.profile) setProfile({ style: s.profile.style ?? "Equilibrado", priority: s.profile.priority ?? "Equilíbrio" });
      if (activeSession.concurrency != null) setConcurrency(activeSession.concurrency);
      if (s?.glossary?.length) setGlossaryText(s.glossary.map((g:any)=> `${g.sourceTerm} → ${g.targetTerm}`).join("\n"));
      else if (s && !s.glossary?.length) setGlossaryText("");
    } catch {}
  }, [activeSession?.id]);

  useEffect(()=>{ fetch("/api/providers").then(r=>r.json()).then(setProviders); },[]);
  useEffect(()=>{
    if (!providers.length) return;
    if (!providerId) setProviderId(initialSettings?.providerId && providers.some(p=>p.id===initialSettings.providerId) ? initialSettings.providerId : providers[0].id);
  },[providers, providerId, initialSettings?.providerId]);

  useEffect(()=>{
    if (!providerId) return;
    if (initialSettings?.model) return;
    if (activeSession?.model) return;
    const p=providers.find(x=>x.id===providerId);
    if(p && !model) setModel(p.defaultModel ?? "");
  },[providerId, providers, initialSettings?.model, activeSession?.model, model]);

  const loadModels=async()=>{
    if(!providerId) return;
    setLoadingModels(true);
    try{
      const res=await fetch(`/api/providers/${providerId}/models`);
      const data=await res.json();
      if(Array.isArray(data)) setModels(data.map((m:any)=>m.id ?? m));
      else alert(data.error ?? t("common.error"));
    } catch{} finally{ setLoadingModels(false); }
  };

  useEffect(()=>{
    const tokens = subtitleCount * 20;
    setEstimate(formatApprox(tokens));
  },[subtitleCount]);

  const buildPayload=()=>{
    const glossary = glossaryText.split("\n").filter(Boolean).map((line: string)=>{
      const [a,b]=line.split("→").map((s: string)=>s.trim());
      if(!a||!b) return null;
      return { sourceTerm:a, targetTerm:b };
    }).filter(Boolean) as any[];
    return {
      projectId, providerId, model: model || "gpt-4o-mini",
      sourceLang, targetLang,
      profile: { style: profile.style, formality:"Neutro", priority: profile.priority, subtitleConcision:true, literalness:"Equilibrado", naturalness:"Alta" },
      glossary,
      batchConfig:{ targetTokens:1800, minSubtitles:6, maxSubtitles:24, contextBefore:10, contextAfter:5 },
      concurrency,
    };
  };

  const start=async()=>{
    setStarting(true);
    const payload = buildPayload();
    const res=await fetch("/api/translations", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(payload) });
    const data=await res.json();
    setStarting(false);
    if(!res.ok) alert(data.error ?? t("translation.start.fail"));
    else onStarted(data.sessionId);
  };

  const saveSessionConfig=async()=>{
    if (!activeSession) return;
    setSaving(true);
    const payload = buildPayload();
    const res=await fetch(`/api/translations/${activeSession.id}`, { method:"PATCH", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ action:"updateConfig", ...payload }) });
    const data=await res.json().catch(()=>({}));
    setSaving(false);
    if(!res.ok) alert(data.error ?? t("common.error"));
    else { onSaved?.(); alert(t("common.saved")); }
  };

  return <Card>
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-semibold">{t("translation.start.title")}</h3>
      {activeSession && <span className="inline-flex items-center gap-1.5 text-xs truncate"><span className="text-muted-foreground">{t("projects.editingSession", { name: activeSession.name ?? activeSession.id.slice(0,6) })}</span><span className="inline-flex"><StatusBadge status={activeSession.status} className="text-[10px] py-0" /></span></span>}
    </div>


    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <Label>{t("translation.start.provider")}</Label>
        <Select value={providerId} onValueChange={setProviderId}>
          <SelectTrigger><SelectValue placeholder={t("common.search")} /></SelectTrigger>
          <SelectContent>
            {providers.map((p:any)=> <SelectItem key={p.id} value={p.id}>{p.name} — {p.baseUrl}</SelectItem>)}
          </SelectContent>
        </Select>
        {!providers.length && <p className="mt-1 text-xs text-amber-600">{t("translation.start.noProvider")}</p>}
      </div>
      <div>
        <Label>{t("translation.start.model")}</Label>
        <div className="flex gap-2">
          <Input value={model} onChange={e=>setModel(e.target.value)} placeholder={t("translation.start.modelPlaceholder")} />
          <Button onClick={loadModels} disabled={loadingModels} size="sm" className="rounded-full gap-1.5"><List className="h-3.5 w-3.5" aria-hidden />{loadingModels?"...":t("translation.start.list")}</Button>
        </div>
        {models.length>0 && <div className="mt-1 flex flex-wrap gap-1">{models.slice(0,12).map((m,i)=> <button key={`${m}-${i}`} onClick={()=>setModel(m)} className="rounded border px-2 py-0.5 text-xs hover:bg-muted">{m}</button>)}</div>}
      </div>
      <div>
        <Label>{t("translation.start.style")}</Label>
        <Select value={profile.style} onValueChange={(v)=>setProfile(p=>({...p, style:v}))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Natural">Natural</SelectItem><SelectItem value="Equilibrado">Equilibrado</SelectItem><SelectItem value="Literal">Literal</SelectItem><SelectItem value="Cinematográfico">Cinematográfico</SelectItem><SelectItem value="Informal">Informal</SelectItem><SelectItem value="Formal">Formal</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>{t("translation.start.priority")}</Label>
        <Select value={profile.priority} onValueChange={(v)=>setProfile(p=>({...p, priority:v}))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Fidelidade">Fidelidade</SelectItem><SelectItem value="Naturalidade">Naturalidade</SelectItem><SelectItem value="Equilíbrio">Equilíbrio</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>{t("translation.start.concurrency")}</Label>
        <Select value={String(concurrency)} onValueChange={(v)=>setConcurrency(parseInt(v))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1</SelectItem><SelectItem value="2">2</SelectItem><SelectItem value="4">4</SelectItem><SelectItem value="8">8</SelectItem><SelectItem value="12">12</SelectItem><SelectItem value="16">16</SelectItem>
          </SelectContent>
        </Select>
        <p className="mt-1 text-xs text-muted-foreground">{concurrency <= 4 ? t("translation.start.concurrencyHint.conservative") : concurrency <= 8 ? t("translation.start.concurrencyHint.moderate") : t("translation.start.concurrencyHint.aggressive")}</p>
      </div>
      <div>
        <Label>{t("translation.start.glossary")}</Label>
        <textarea value={glossaryText} onChange={e=>setGlossaryText(e.target.value)} placeholder={t("translation.start.glossaryPlaceholder")} rows={3} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2.5">
      <Tooltip content={t("translation.start.tooltips.estimate")}>
        <span className="inline-flex cursor-help"><Badge variant="secondary" className="gap-1.5 text-[11px] font-normal"><Hash className="h-3 w-3 shrink-0" aria-hidden />{estimate} (input)</Badge></span>
      </Tooltip>
      <Tooltip content={t("translation.start.tooltips.batch")}>
        <span className="inline-flex cursor-help"><Badge variant="secondary" className="gap-1.5 text-[11px] font-normal"><Layers className="h-3 w-3 shrink-0" aria-hidden />{t("translation.start.badges.batch")}</Badge></span>
      </Tooltip>
      <Tooltip content={t("translation.start.tooltips.context")}>
        <span className="inline-flex cursor-help"><Badge variant="outline" className="gap-1.5 text-[11px] font-normal"><Clock3 className="h-3 w-3 shrink-0" aria-hidden />{t("translation.start.badges.context")}<Info className="h-3 w-3 opacity-60" aria-hidden /></Badge></span>
      </Tooltip>
    </div>
    <div className="mt-4 flex justify-end gap-2">
      {activeSession && <Button onClick={saveSessionConfig} disabled={saving || !providerId || !model} size="sm" className="rounded-full gap-1.5"><Save className="h-3.5 w-3.5" aria-hidden />{saving ? t("common.saving") : t("common.save")}</Button>}
      <Button onClick={start} disabled={!providerId || !model || starting} size="sm" className="rounded-full gap-1.5">{starting ? <><Check className="h-3.5 w-3.5 animate-pulse" aria-hidden />{t("translation.start.starting")}</> : <><Languages className="h-3.5 w-3.5" aria-hidden />{t("translation.start.translate")}</>}</Button>
    </div>
  </Card>;
}