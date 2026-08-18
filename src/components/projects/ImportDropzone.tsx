"use client";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { LANGUAGES, TARGET_LANGUAGES } from "@/config/languages";
import { useI18n } from "@/i18n/context";

export function ImportDropzone({ onImported }: { onImported: (id:string)=>void }){
  const { t } = useI18n();
  const [file, setFile] = useState<File|null>(null);
  const [content, setContent] = useState<string>("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("pt-BR");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const [issues, setIssues] = useState<any[]>([]);

  const handleFile = useCallback(async (f:File)=>{
    setFile(f); setError(null); setIssues([]);
    const text=await f.text();
    setContent(text);
    try {
      const res=await fetch("/api/parse", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ content: text }) });
      const data=await res.json();
      if (data.issues) setIssues(data.issues);
      if (data.hasFatal) setError(t("importDropzone.fatal"));
    } catch {}
  },[t]);

  const onDrop=(e:React.DragEvent)=>{ e.preventDefault(); setDragOver(false); const f=e.dataTransfer.files[0]; if(f) handleFile(f); };
  const importNow=async()=>{
    if(!content) return;
    setLoading(true); setError(null);
    try{
      const res=await fetch("/api/projects/import", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ name: file?.name.replace(/\.srt$/i,""), filename: file?.name ?? "upload.srt", content, sourceLang, targetLang }) });
      const data=await res.json();
      if(!res.ok) { setError(data.error + (data.issues? " — "+data.issues.map((i:any)=>i.message).join("; "):"")); setIssues(data.issues??[]); return; }
      onImported(data.projectId);
    } catch(e:any){ setError(e.message); } finally{ setLoading(false); }
  };

  return <Card className="overflow-hidden">
    <div
      onDragOver={e=>{e.preventDefault(); setDragOver(true);}}
      onDragLeave={()=>setDragOver(false)}
      onDrop={onDrop}
      className={"relative rounded-xl border-2 border-dashed p-8 text-center transition-all " + (dragOver ? "border-primary bg-primary/5 scale-[1.01] shadow-sm" : "border-muted-foreground/20 hover:border-muted-foreground/30 hover:bg-muted/20")}
    >
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">↥</div>
      <p className="text-sm font-medium">{t("importDropzone.drag")}</p>
      <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">{t("importDropzone.hint")}</p>
      <div className="mt-4 flex justify-center">
        <label className="cursor-pointer">
          <span className="inline-flex h-9 items-center rounded-lg border bg-background px-4 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors">{t("common.chooseFile")}</span>
          <input type="file" accept=".srt,text/plain" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if(f) handleFile(f); }} />
        </label>
      </div>
      {file && <div className="mt-3 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs shadow-sm">{t("importDropzone.file")} <b className="font-medium">{file.name}</b> — {(file.size/1024).toFixed(1)} KB — {issues.length? `${issues.length} ${t("common.warnings")}`: <span className="text-emerald-600 dark:text-emerald-400">{t("common.ready")}</span>} </div>}
    </div>

    {content && <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>{t("common.language.source")}</Label>
        <Select value={sourceLang} onValueChange={setSourceLang}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(l=> <SelectItem key={l.code} value={l.code}>{t(l.labelKey)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>{t("common.language.targetRequired")}</Label>
        <Select value={targetLang} onValueChange={setTargetLang}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {TARGET_LANGUAGES.map(l=> <SelectItem key={l.code} value={l.code}>{t(l.labelKey)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>}

    {issues.length>0 && <div className="mt-3 max-h-40 overflow-auto rounded-xl border bg-muted/30 p-3 text-xs space-y-1">
      {issues.map((it:any,i:number)=> <div key={i} className={it.severity==="fatal"?"text-red-600 dark:text-red-400":it.severity==="warning"?"text-amber-600 dark:text-amber-400":"text-muted-foreground"}>{it.severity.toUpperCase()}{it.sequence? ` #${it.sequence}`:""}: {it.message}</div>)}
    </div>}

    {error && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

    <div className="mt-5 flex justify-end">
      <Button disabled={!content || loading} onClick={importNow} size="sm" className="min-w-28 rounded-full gap-1.5"><Upload className="h-3.5 w-3.5" aria-hidden />{loading?t("importDropzone.importing"):t("importDropzone.import")}</Button>
    </div>
  </Card>;
}