export interface ReadabilityConfig { maxLines: number; maxCharsPerLine: number; maxCPS: number; }
export const DEFAULT_READABILITY: ReadabilityConfig = { maxLines: 2, maxCharsPerLine: 42, maxCPS: 20 };

export interface ReadabilityIssue { sequence: number; kind: "lines"|"charsPerLine"|"cps"; message: string; }

export function validateReadability(entries: { sequence:number; startTime:number; endTime:number; rawText:string; translatedText?: string|null }[], cfg=DEFAULT_READABILITY): ReadabilityIssue[] {
  const out: ReadabilityIssue[] = [];
  for (const e of entries){
    const text = e.translatedText ?? e.rawText;
    const lines = text.split("\n");
    if (lines.length > cfg.maxLines) out.push({ sequence: e.sequence, kind: "lines", message: `Muitas linhas (${lines.length} > ${cfg.maxLines})` });
    for (const line of lines) if (line.length > cfg.maxCharsPerLine) out.push({ sequence: e.sequence, kind: "charsPerLine", message: `Linha longa (${line.length} > ${cfg.maxCharsPerLine})` });
    const durationSec = (e.endTime - e.startTime)/1000;
    const chars = text.replace(/\n/g,"").length;
    const cps = durationSec>0 ? chars/durationSec : Infinity;
    if (cps > cfg.maxCPS) out.push({ sequence: e.sequence, kind: "cps", message: `CPS alto (${cps.toFixed(1)} > ${cfg.maxCPS})` });
  }
  return out;
}
