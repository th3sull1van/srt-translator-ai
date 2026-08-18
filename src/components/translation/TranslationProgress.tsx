"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/lib/status";
import { useI18n } from "@/i18n/context";
import { ensureNotificationPermission, notifyWithSound } from "@/lib/notify";
import { formatDurationShort, formatEta } from "@/lib/format";
import { Clock, Zap, Timer, Hourglass, AlertCircle, Pause, Ban, Play, RotateCcw, CheckCircle2 } from "lucide-react";

export function TranslationProgress({ sessionId, onDone }: { sessionId:string; onDone?:()=>void }){
  const { t } = useI18n();
  const [data, setData]=useState<any>(null);
  const [error, setError]=useState<string|null>(null);
  const [soundOn, setSoundOn]=useState(true);
  const lastStatus = useRef<string | null>(null);
  const hasNotified = useRef<Set<string>>(new Set());
  const [tick, setTick]=useState(0);
  const dataRef = useRef<any>(null);
  useEffect(()=>{ dataRef.current = data; }, [data]);

  useEffect(()=>{
    try { const v = localStorage.getItem("notifySound"); if (v === "0") setSoundOn(false); } catch {}
  },[]);

  const toggleSound=()=>{
    const next = !soundOn;
    setSoundOn(next);
    try { localStorage.setItem("notifySound", next ? "1" : "0"); } catch {}
  };

  useEffect(()=>{
    const es=new EventSource(`/api/translations/${sessionId}/stream`);
    es.onmessage=(ev)=>{
      try{
        const j=JSON.parse(ev.data);
        if(j.type==="progress") {
          setData(j);
          const s: string = j.status;
          if (s && ["COMPLETED","CANCELLED"].includes(s)) setError(null);
          if (s && s !== lastStatus.current) {
            const prev = lastStatus.current;
            lastStatus.current = s;
            const terminal = ["COMPLETED","FAILED","NEEDS_REVIEW","CANCELLED","PAUSED"];
            if (terminal.includes(s) && prev !== s) {
              const key = `${sessionId}-${s}`;
              if (!hasNotified.current.has(key)) {
                hasNotified.current.add(key);
                const idShort = sessionId.slice(0, 8);
                const total = j.total ?? j.progress?.total ?? "?";
                ensureNotificationPermission().catch(()=>{});
                if (soundOn) {
                  if (s === "COMPLETED") notifyWithSound("completed", t("notify.completedTitle"), t("notify.completedBody", { id: idShort, count: String(total) }));
                  else if (s === "FAILED") notifyWithSound("error", t("notify.errorTitle"), t("notify.errorBody", { id: idShort }));
                  else if (s === "NEEDS_REVIEW") notifyWithSound("error", t("notify.reviewTitle"), t("notify.reviewBody", { id: idShort }));
                  else if (s === "PAUSED") notifyWithSound("paused", t("notify.pausedTitle"), t("notify.pausedBody", { id: idShort }));
                  else if (s === "CANCELLED") notifyWithSound("cancelled", t("notify.cancelledTitle"), t("notify.cancelledBody", { id: idShort }));
                } else {
                  if (s === "COMPLETED") notifyWithSound("completed", t("notify.completedTitle"), t("notify.completedBody", { id: idShort, count: String(total) }));
                  else if (s === "FAILED") notifyWithSound("error", t("notify.errorTitle"), t("notify.errorBody", { id: idShort }));
                  else if (s === "NEEDS_REVIEW") notifyWithSound("error", t("notify.reviewTitle"), t("notify.reviewBody", { id: idShort }));
                }
              }
            }
          }
        }
        if(j.type==="error") setError(j.message);
      } catch{}
    };
    es.onerror=()=>{
      // EventSource fires onerror on normal close (stream closed after COMPLETED) — ignore if already terminal
      if (dataRef.current && ["COMPLETED","CANCELLED","FAILED","NEEDS_REVIEW"].includes(dataRef.current.status)) return;
      setError(t("translation.progress.sseError"));
    };
    return ()=> es.close();
  },[sessionId, t, soundOn]);

  useEffect(()=>{
    if (!data || !["TRANSLATING","PAUSED"].includes(data.status)) return;
    const i = setInterval(()=> setTick(v=>v+1), 1000);
    return ()=> clearInterval(i);
  }, [data?.status]);

  const ctl=async(action:string)=>{
    const res=await fetch(`/api/translations/${sessionId}`, { method:"PATCH", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ action }) });
    const j=await res.json();
    if(!res.ok) alert(j.error ?? t("common.error"));
    if(action==="resume") window.location.reload();
  };

  const doneFired = useRef(false);
  useEffect(()=>{
    if (data?.status==="COMPLETED" || data?.status==="NEEDS_REVIEW") {
      if (!doneFired.current) { doneFired.current = true; onDone?.(); }
    } else {
      doneFired.current = false;
    }
  },[data?.status, onDone]);

  if(!data) return <Card className="border-dashed"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden />{t("translation.progress.connecting")}</p><Button variant="ghost" size="sm" onClick={()=>{ const n=!soundOn; setSoundOn(n); try{localStorage.setItem("notifySound", n?"1":"0");}catch{} }} title={t("notify.soundToggle")} aria-label={t("notify.soundToggle")} className="h-7 px-2 text-xs">{soundOn ? "🔔" : "🔕"} {t("notify.soundToggle")}</Button></div>{error && <p className="text-xs text-amber-600 mt-2">{error}</p>}</Card>;

  void tick;
  const pct = data.total ? Math.round((data.completed/data.total)*1000)/10 : 0;
  const isRunning = data.status==="TRANSLATING";
  const isDone = data.status==="COMPLETED";
  const isError = data.status==="FAILED" || data.status==="NEEDS_REVIEW";

  return <Card className={isRunning ? "ring-1 ring-amber-200 dark:ring-amber-900/50" : isDone ? "ring-1 ring-emerald-200 dark:ring-emerald-900/50" : isError ? "ring-1 ring-red-200 dark:ring-red-900/50" : ""}>
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <StatusBadge status={data.status} />
        <span className="text-xs text-muted-foreground font-normal" title="Lotes concluídos / total">{data.completed} / {data.total} • {pct}%</span>
      </h3>
      <Button variant="ghost" size="sm" onClick={toggleSound} title={t("notify.soundToggle")} aria-label={t("notify.soundToggle")} className="h-7 px-2 text-xs shrink-0">{soundOn ? "🔔" : "🔕"}</Button>
    </div>
    <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden p-0.5">
      <div className={"h-full rounded-full transition-all duration-500 " + (isDone ? "bg-emerald-500" : isError ? "bg-red-500" : isRunning ? "bg-amber-500" : "bg-primary")} style={{ width: `${pct}%` }} />
    </div>

    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
      <div className="rounded-xl border bg-muted/30 px-3 py-2 flex flex-col gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] tracking-wide uppercase text-muted-foreground"><Clock className="h-3 w-3" aria-hidden />{t("translation.progress.elapsed", { time: "" }).replace(": ","").replace(":","") || "Decorrido"}</span>
        <span className="font-mono font-semibold text-sm">{data.elapsedMs != null ? formatDurationShort(data.elapsedMs) : "—"}</span>
      </div>
      <div className="rounded-xl border bg-muted/30 px-3 py-2 flex flex-col gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] tracking-wide uppercase text-muted-foreground"><Zap className="h-3 w-3" aria-hidden />tok/s</span>
        <span className="font-mono font-semibold text-sm">{data.tokensPerSecond != null ? t("translation.progress.tokensPerSecond", { count: String(data.tokensPerSecond) }) : "—"}</span>
      </div>
      <div className="rounded-xl border bg-muted/30 px-3 py-2 flex flex-col gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] tracking-wide uppercase text-muted-foreground" title={data.translating > 1 ? `${data.translating} lotes em paralelo` : ""}><Timer className="h-3 w-3" aria-hidden />{data.currentBatch ? t("translation.progress.batchProgress", { current: String(data.currentBatch.batchNumber), total: String(data.total) }) + (data.translating > 1 ? ` (+${data.translating - 1})` : "") : t("translation.progress.etaBatch", { time: "" }).replace(": ","").replace("—","").trim() || "ETA lote"}</span>
        <span className="font-mono font-semibold text-sm">{data.etaBatchMs != null ? formatEta(data.etaBatchMs) : data.avgLatencyMs != null ? formatDurationShort(data.avgLatencyMs) : "—"}</span>
        {data.currentBatch && <span className="text-[10px] text-muted-foreground">{t("translation.progress.batchTime", { time: data.batchElapsedMs != null ? formatDurationShort(data.batchElapsedMs) : "—" })} • {t("translation.progress.avgLatency", { time: data.avgLatencyMs != null ? formatDurationShort(data.avgLatencyMs) : "—" })}</span>}
      </div>
      <div className="rounded-xl border bg-muted/30 px-3 py-2 flex flex-col gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] tracking-wide uppercase text-muted-foreground"><Hourglass className="h-3 w-3" aria-hidden />{t("translation.progress.etaTotal", { time: "" }).replace(": ","").replace("—","").trim() || "ETA total"}</span>
        <span className="font-mono font-semibold text-sm">{data.etaTotalMs != null ? formatEta(data.etaTotalMs) : "—"}</span>
      </div>
    </div>

    <div className="mt-3 flex flex-wrap gap-1.5">
      {data.failed > 0 && <Badge variant="secondary" className="gap-1 bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900"><AlertCircle className="h-3 w-3" aria-hidden />{t("translation.progress.failures", { count: String(data.failed) })}</Badge>}
      {data.tokenUsage && <Badge variant="secondary" className="font-mono gap-1"><Zap className="h-3 w-3" aria-hidden />{t("translation.progress.tokens", { input: String(data.tokenUsage.input), output: String(data.tokenUsage.output) })}</Badge>}
      {data.pending != null && data.pending > 0 && <Badge variant="default" className="gap-1"><Hourglass className="h-3 w-3" aria-hidden />{data.pending} pendentes</Badge>}
    </div>
    {error && <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-2">
      {(data.status==="TRANSLATING" || data.status==="PREPARING") && <>
        <Button variant="default" size="sm" onClick={()=>ctl("pause")} className="rounded-full gap-1.5"><Pause className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.pause")}</Button>
        <Button variant="default" size="sm" onClick={()=>ctl("cancel")} className="rounded-full gap-1.5"><Ban className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.cancel")}</Button>
      </>}
      {data.status==="PENDING" && <>
        {data.completed > 0 && data.completed < data.total ? (
          <Button variant="default" size="sm" onClick={()=>ctl("resume")} className="rounded-full gap-1.5"><Play className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.resume")}</Button>
        ) : (
          <Button variant="default" size="sm" onClick={()=>ctl("pause")} className="rounded-full gap-1.5"><Pause className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.pause")}</Button>
        )}
        <Button variant="default" size="sm" onClick={()=>ctl("cancel")} className="rounded-full gap-1.5"><Ban className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.cancel")}</Button>
      </>}
      {data.status==="PAUSED" && <Button variant="default" size="sm" onClick={()=>ctl("resume")} className="rounded-full gap-1.5"><Play className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.resume")}</Button>}
      {data.status==="CANCELLING" && <span className="text-xs text-muted-foreground inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />{t("translation.progress.cancelling")}</span>}
      {(data.status==="FAILED"||data.status==="NEEDS_REVIEW") && <>
        <Button size="sm" onClick={()=>ctl("retry")} className="rounded-full gap-1.5"><RotateCcw className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.retry")}</Button>
        <Button variant="default" size="sm" onClick={()=>ctl("resume")} className="rounded-full gap-1.5"><Play className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.resume")}</Button>
      </>}
      {data.status==="COMPLETED" && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />{t("translation.progress.completed")}</span>}
    </div>
  </Card>;
}