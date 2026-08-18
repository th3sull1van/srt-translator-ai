"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plug, List, Save, Plus, Pencil, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/layout/PageHeader";
import { Stack, Grid } from "@/components/ds";
import { useI18n } from "@/i18n/context";

type Editing = { id: string; name: string; baseUrl: string; apiKey: string; defaultModel: string } | null;

export default function SettingsPage(){
  const { t } = useI18n();
  const [providers, setProviders]=useState<any[]>([]);
  const [form, setForm]=useState({ name:"", baseUrl:"", apiKey:"", defaultModel:"" });
  const [editing, setEditing]=useState<Editing>(null);
  const [testResult, setTestResult]=useState<string|null>(null);
  const [models, setModels]=useState<string[]>([]);
  const load=async()=>{ const r=await fetch("/api/providers"); const data=await r.json(); setProviders(Array.isArray(data)?data:[]); };
  useEffect(()=>{ load(); },[]);

  const reset=()=>{ setForm({ name:"", baseUrl:"", apiKey:"", defaultModel:"" }); setEditing(null); setTestResult(null); setModels([]); };

  const add=async()=>{
    const payload: any = { ...form };
    if (editing && form.apiKey.includes("•")) delete payload.apiKey;
    const res = editing
      ? await fetch(`/api/providers/${editing.id}`, { method:"PUT", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(payload) })
      : await fetch("/api/providers", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(payload) });
    const data = await res.json().catch(()=> ({}));
    if(!res.ok) alert(data.error ?? t("settings.failSave"));
    else { reset(); load(); }
  };

  const startEdit=(p:any)=>{
    setEditing({ id: p.id, name: p.name, baseUrl: p.baseUrl, apiKey: p.apiKey ?? "", defaultModel: p.defaultModel });
    setForm({ name: p.name ?? "", baseUrl: p.baseUrl ?? "", apiKey: "", defaultModel: p.defaultModel ?? "" });
    setTestResult(null);
  };

  const remove=async(id:string)=>{
    if(!confirm(t("settings.confirmDelete"))) return;
    const res=await fetch(`/api/providers/${id}`, { method:"DELETE" });
    if(!res.ok){ const d=await res.json().catch(()=>({})); alert(d.error??t("settings.failRemove")); return; }
    if(editing?.id===id) reset();
    load();
  };

  const test=async()=>{
    const baseUrl = editing ? (form.baseUrl || editing.baseUrl) : form.baseUrl;
    const apiKey = form.apiKey || editing?.apiKey || "";
    const model = form.defaultModel || editing?.defaultModel || "";
    if(!baseUrl || !apiKey){ setTestResult(t("settings.needUrlKey")); return; }
    if(apiKey.includes("•")){ setTestResult(t("settings.keepKey")); return; }
    setTestResult(t("common.loading"));
    const res=await fetch("/api/providers/test", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ baseUrl, apiKey, model }) });
    const data=await res.json();
    setTestResult(data.ok? t("settings.ok", { msg: data.message, ms: String(data.latencyMs ?? 0) }) : t("settings.fail", { msg: data.message }));
  };

  const listModels=async()=>{
    const baseUrl = editing ? (form.baseUrl || editing.baseUrl) : form.baseUrl;
    const apiKey = form.apiKey || editing?.apiKey || "";
    if(!baseUrl || !apiKey){ alert(t("settings.needUrlKey")); return; }
    if(apiKey.includes("•")){ alert(t("settings.keepKey")); return; }
    const res=await fetch("/api/providers/models", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ baseUrl, apiKey }) });
    const data=await res.json();
    if(Array.isArray(data)) setModels(data.map((m:any)=> m?.id ?? String(m)));
    else alert(data.error ?? t("common.error"));
  };

  const isEditing = !!editing;

  return <Stack gap="lg">
    <PageHeader title={t("settings.title")} description={t("settings.description")} />
    <Grid cols={1} gap="lg" className="lg:grid-cols-2">
      <Card>
        <h3 className="font-semibold">{isEditing ? t("settings.editing", { name: editing!.name }) : t("settings.addProvider")}</h3>
        <div className="mt-4 space-y-3">
          <div><Label>{t("settings.name")}</Label><Input value={isEditing ? form.name || editing!.name : form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="OpenAI / Groq / Local" /></div>
          <div><Label>{t("settings.baseUrl")}</Label><Input value={isEditing ? form.baseUrl || editing!.baseUrl : form.baseUrl} onChange={e=>setForm({...form, baseUrl:e.target.value})} placeholder="https://api.openai.com/v1" /></div>
          <div><Label>{t("settings.apiKey")} {isEditing && <span className="text-xs text-muted-foreground">{t("settings.apiKeyHint")}</span>}</Label><Input value={form.apiKey} onChange={e=>setForm({...form, apiKey:e.target.value})} placeholder={isEditing ? t("settings.masked") : t("settings.apiKeyFull")} type="password" /></div>
          <div><Label>{t("settings.defaultModel")}</Label><Input value={isEditing ? form.defaultModel || editing!.defaultModel : form.defaultModel} onChange={e=>setForm({...form, defaultModel:e.target.value})} placeholder={t("settings.modelPlaceholder")} /></div>
          {models.length>0 && <div className="flex flex-wrap gap-1 text-xs">{models.slice(0,20).map((m, i)=> <button key={`${m}-${i}`} onClick={()=>setForm({...form, defaultModel:m})} className="rounded border px-2 py-0.5 hover:bg-muted">{m}</button>)}</div>}
          {testResult && <p className="text-xs text-muted-foreground">{testResult}</p>}
          <div className="flex gap-2 flex-wrap">
            <Button onClick={test} disabled={!form.baseUrl && !editing?.baseUrl} size="sm" className="rounded-full gap-1.5"><Plug className="h-3.5 w-3.5" aria-hidden />{t("settings.testConnection")}</Button>
            <Button onClick={listModels} disabled={!form.baseUrl && !editing?.baseUrl} size="sm" className="rounded-full gap-1.5"><List className="h-3.5 w-3.5" aria-hidden />{t("settings.listModels")}</Button>
            <div className="ml-auto flex gap-2">
              {isEditing && <Button onClick={reset} size="sm" className="rounded-full gap-1.5">{t("common.cancel")}</Button>}
              <Button onClick={add} disabled={isEditing ? !(form.name || editing!.name) : !form.name || !form.baseUrl || (!isEditing && !form.apiKey)} size="sm" className="rounded-full gap-1.5">{isEditing ? <><Save className="h-3.5 w-3.5" aria-hidden />{t("common.save")}</> : <><Plus className="h-3.5 w-3.5" aria-hidden />{t("common.add")}</>}</Button>
            </div>
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold">{t("settings.registered")}</h3>
        <div className="mt-3 space-y-2">
          {providers.length===0 ? <p key="empty" className="text-sm text-muted-foreground text-center py-6 border border-dashed rounded-xl">{t("settings.none")}</p> : providers.map((p:any, i:number)=> <div key={p.id ?? `provider-${i}`} className="flex items-center justify-between rounded-xl border bg-card px-3 py-3 text-sm gap-3 hover:bg-accent/30 transition-colors">
            <div className="min-w-0 flex items-center gap-3">
              <span className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold shrink-0">{(p.name?.[0] ?? "?").toUpperCase()}</span>
              <div className="min-w-0">
                <div className="font-medium truncate">{p.name} — {p.defaultModel}</div>
                <div className="text-xs text-muted-foreground truncate">{p.baseUrl} • {p.apiKey}</div>
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button size="sm" onClick={()=>startEdit(p)} className="rounded-full gap-1.5"><Pencil className="h-3.5 w-3.5" aria-hidden />{t("common.edit")}</Button>
              <Button size="sm" onClick={()=>remove(p.id)} className="rounded-full gap-1.5"><Trash2 className="h-3.5 w-3.5" aria-hidden />{t("common.remove")}</Button>
            </div>
          </div>)}
        </div>
      </Card>
    </Grid>
  </Stack>;
}