"use client";
import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Save, Undo2, Redo2, Search, Replace, ReplaceAll } from "lucide-react";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/lib/status";
import { formatTimecode } from "@/lib/srt/time";
import { useI18n } from "@/i18n/context";

type Sub = { id:string; sequence:number; startTime:number; endTime:number; rawText:string; translatedText:string|null; status:string; metadata:string|null };

export function SubtitleEditor({ projectId, initial }: { projectId:string; initial: Sub[] }){
  const { t } = useI18n();
  const [subs, setSubs] = useState<Sub[]>(initial);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"both"|"original"|"translation">("both");
  const [filter, setFilter] = useState<"all"|"pending"|"failed"|"edited"|"translated">("all");
  const [selected, setSelected] = useState<string|null>(null);
  const [history, setHistory] = useState<Sub[][]>([]);
  const [future, setFuture] = useState<Sub[][]>([]);

  useEffect(()=> setSubs(initial), [initial]);

  const pushHistory=(next:Sub[])=>{
    setHistory(h=> [...h.slice(-20), subs]);
    setFuture([]);
    setSubs(next);
  };

  const undo=()=>{
    if(!history.length) return;
    const prev=history[history.length-1];
    setFuture(f=> [subs, ...f]);
    setHistory(h=> h.slice(0,-1));
    setSubs(prev);
  };
  const redo=()=>{
    if(!future.length) return;
    const nxt=future[0];
    setHistory(h=> [...h, subs]);
    setFuture(f=> f.slice(1));
    setSubs(nxt);
  };

  const filtered=useMemo(()=>{
    return subs.filter(s=>{
      if(filter==="pending" && s.status!=="PENDING") return false;
      if(filter==="failed" && s.status!=="FAILED") return false;
      if(filter==="edited" && s.status!=="EDITED") return false;
      if(filter==="translated" && !s.translatedText) return false;
      if(!query) return true;
      const q=query.toLowerCase();
      const inOrig=s.rawText.toLowerCase().includes(q);
      const inTrans=(s.translatedText??"").toLowerCase().includes(q);
      if(scope==="original") return inOrig;
      if(scope==="translation") return inTrans;
      return inOrig||inTrans;
    });
  },[subs, query, scope, filter]);

  const [replaceFrom, setReplaceFrom]=useState("");
  const [replaceTo, setReplaceTo]=useState("");
  const doReplace=(all:boolean)=>{
    if(!replaceFrom) return;
    const next=subs.map(s=>{
      const target=s.translatedText ?? "";
      if(!target.includes(replaceFrom)) return s;
      if(!all && s.id!==selected) return s;
      return { ...s, translatedText: target.split(replaceFrom).join(replaceTo), status:"EDITED" };
    });
    if(all) pushHistory(next);
    else {
      const idx=subs.findIndex(s=>s.id===selected);
      if(idx>=0){
        const copy=[...subs];
        const tt=copy[idx].translatedText??"";
        copy[idx]={ ...copy[idx], translatedText: tt.split(replaceFrom).join(replaceTo), status:"EDITED" };
        pushHistory(copy);
      }
    }
  };

  const save=async()=>{
    const updates=subs.filter((s,i)=> s.translatedText!==initial[i]?.translatedText || s.status!==initial[i]?.status)
      .map(s=> ({ id:s.id, translatedText: s.translatedText ?? "" }));
    if(!updates.length) return alert(t("editor.nothingToSave"));
    const res=await fetch(`/api/projects/${projectId}/subtitles`, { method:"PATCH", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ updates }) });
    if(!res.ok) alert(t("editor.saveFailed"));
    else alert(t("common.saved"));
  };

  const onKey=(e:React.KeyboardEvent)=>{
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="s"){ e.preventDefault(); save(); }
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="z" && !e.shiftKey){ e.preventDefault(); undo(); }
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="z" && e.shiftKey){ e.preventDefault(); redo(); }
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="f"){ e.preventDefault(); (document.getElementById("search-input") as HTMLInputElement)?.focus(); }
  };

  return <div onKeyDown={onKey} tabIndex={0} className="outline-none space-y-3">
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
      <div className="relative">
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">⌕</span>
        <Input id="search-input" placeholder={t("editor.searchPlaceholder")} value={query} onChange={e=>setQuery(e.target.value)} className="w-64 pl-7" />
      </div>
      <select value={scope} onChange={e=>setScope(e.target.value as any)} className="h-9 rounded-lg border bg-background px-2.5 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring">
        <option value="both">{t("editor.scope.both")}</option><option value="original">{t("editor.scope.original")}</option><option value="translation">{t("editor.scope.translation")}</option>
      </select>
      <select value={filter} onChange={e=>setFilter(e.target.value as any)} className="h-9 rounded-lg border bg-background px-2.5 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring">
        <option value="all">{t("editor.filter.all")}</option><option value="translated">{t("editor.filter.translated")}</option><option value="pending">{t("editor.filter.pending")}</option><option value="edited">{t("editor.filter.edited")}</option><option value="failed">{t("editor.filter.failed")}</option>
      </select>
      <span className="text-xs text-muted-foreground">{filtered.length} / {subs.length}</span>
      <div className="ml-auto flex gap-1.5">
        <Button size="sm" onClick={undo} disabled={!history.length} className="rounded-full gap-1.5"><Undo2 className="h-3.5 w-3.5" aria-hidden />{t("editor.undo")}</Button>
        <Button size="sm" onClick={redo} disabled={!future.length} className="rounded-full gap-1.5"><Redo2 className="h-3.5 w-3.5" aria-hidden />{t("editor.redo")}</Button>
        <Button size="sm" onClick={save} className="rounded-full gap-1.5"><Save className="h-3.5 w-3.5" aria-hidden />{t("editor.save")}</Button>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 p-2.5">
      <Input placeholder={t("editor.replaceFind")} value={replaceFrom} onChange={e=>setReplaceFrom(e.target.value)} className="w-40 h-8" />
      <span className="text-muted-foreground text-xs">→</span>
      <Input placeholder={t("editor.replaceWith")} value={replaceTo} onChange={e=>setReplaceTo(e.target.value)} className="w-40 h-8" />
      <Button size="sm" onClick={()=>doReplace(false)} disabled={!selected} className="rounded-full gap-1.5"><Replace className="h-3.5 w-3.5" aria-hidden />{t("editor.replace")}</Button>
      <Button size="sm" onClick={()=>doReplace(true)} className="rounded-full gap-1.5"><ReplaceAll className="h-3.5 w-3.5" aria-hidden />{t("editor.replaceAll")}</Button>
      <span className="ml-auto text-xs text-muted-foreground hidden sm:inline">{t("editor.shortcuts")}</span>
    </div>

    <div className="overflow-hidden rounded-xl border shadow-sm">
      <div className="grid grid-cols-[84px_1fr_1fr] bg-muted/60 px-3 py-2 text-xs font-semibold tracking-wide text-muted-foreground backdrop-blur">
        <div>{t("editor.cols.time")}</div><div>{t("editor.cols.original")}</div><div>{t("editor.cols.translation")}</div>
      </div>
      <div className="divide-y max-h-[60vh] overflow-auto">
        {filtered.map(s=>{
          const isSel=selected===s.id;
          return <div key={s.id} onClick={()=>setSelected(s.id)} className={"grid grid-cols-[84px_1fr_1fr] gap-3 px-3 py-2.5 text-sm cursor-pointer transition-colors " + (isSel ? "bg-primary/[0.06] ring-1 ring-inset ring-primary/20" : "hover:bg-muted/40")}>
            <div className="text-xs space-y-1">
              <div className="font-mono font-semibold tracking-tight">#{s.sequence}</div>
              <div className="text-[11px] leading-none text-muted-foreground font-mono">{formatTimecode(s.startTime)}<br/>→ {formatTimecode(s.endTime)}</div>
              <StatusBadge status={s.status} className="mt-1.5 text-[10px] px-2 py-0" />
            </div>
            <div className="whitespace-pre-wrap break-words text-xs leading-relaxed bg-card/50 rounded-lg border p-2 min-h-10">{s.rawText || <span className="text-muted-foreground italic">—</span>}</div>
            <div>
              <textarea value={s.translatedText ?? ""} onChange={e=>{
                const v=e.target.value;
                setSubs(prev=> prev.map(x=> x.id===s.id? { ...x, translatedText:v, status:"EDITED" }:x));
              }} onFocus={()=>setSelected(s.id)} rows={Math.max(2, (s.rawText.split("\n").length))} className="w-full rounded-lg border bg-background px-2.5 py-2 text-xs leading-relaxed shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent placeholder:text-muted-foreground/60" placeholder={t("editor.placeholder")} />
            </div>
          </div>;
        })}
        {filtered.length===0 && <div className="p-10 text-center text-sm text-muted-foreground">{t("editor.empty")}</div>}
      </div>
    </div>
    <p className="text-xs text-muted-foreground px-1">{t("editor.count", { filtered: String(filtered.length), total: String(subs.length) })}</p>
  </div>;
}