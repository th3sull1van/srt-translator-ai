import { formatTimecode } from "./time";
import type { SubtitleEntry } from "@/types";

export function serializeSrt(entries: SubtitleEntry[], opts?: { useTranslated?: boolean; encoding?: "utf8"|"utf8-bom" }): string {
  const useTranslated = opts?.useTranslated ?? true;
  const sorted = [...entries].sort((a,b)=>a.sequence-b.sequence);
  const lines: string[] = [];
  sorted.forEach((e, idx)=>{
    const n = idx+1;
    const text = (useTranslated && e.translatedText!=null && e.translatedText!=="") ? e.translatedText : e.rawText;
    lines.push(String(n));
    lines.push(`${formatTimecode(e.startTime)} --> ${formatTimecode(e.endTime)}`);
    // preserve line breaks as stored (\n)
    lines.push(text);
    lines.push("");
  });
  const serialized = lines.join("\n");
  if (opts?.encoding === "utf8-bom") {
    return "\uFEFF" + serialized;
  }
  return serialized;
}

export function buildExportFilename(original: string, targetLang: string, sourceLang?: string): string {
  const base = original.replace(/\.srt$/i, "");
  if (sourceLang && sourceLang!=="auto") return `${base}.${sourceLang}-${targetLang}.srt`;
  return `${base}.${targetLang}.srt`;
}
