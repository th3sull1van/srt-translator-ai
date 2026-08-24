import { nanoid } from "nanoid";
import { parseTimecode } from "./time";
import { hasTags, hasMusic, hasSDH } from "./markup";
import type { ParseResult, ParseIssue, SubtitleEntry, SubtitleMetadata } from "@/types";

function buildMetadata(start:number,end:number, rawText:string): SubtitleMetadata {
  const lines = rawText.split("\n");
  const charCount = rawText.replace(/\n/g,"").length;
  const cps = end>start ? charCount / ((end-start)/1000) : 0;
  return {
    charCount,
    lineCount: lines.length,
    charsPerSecond: Math.round(cps*10)/10,
    hasTags: hasTags(rawText),
    hasMusic: hasMusic(rawText),
    hasSDH: hasSDH(rawText),
  };
}

export function parseSrt(input: string): ParseResult {
  const issues: ParseIssue[] = [];
  const entries: SubtitleEntry[] = [];

  // Strip BOM
  let text = input.replace(/^\uFEFF/, "");
  // Normalize CRLF -> LF (preserve detection but split on LF)
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Normalize whitespace-only lines to empty lines so \n{2,} splits correctly
  text = text.replace(/^[ \t]+$/gm, "");

  if (!text.trim()) {
    issues.push({ severity: "fatal", message: "Arquivo vazio.", code: "empty_file" });
    return { entries: [], issues, hasFatal: true };
  }

  // Split into blocks by blank lines (one or more empty lines)
  const rawBlocks = text.split(/\n{2,}/).map(b=>b.trim()).filter(b=>b.length>0);
  // Also handle case where separators are single blank line already normalized: split above works

  // Fallback: if no double-newline, try single splitting more carefully
  // The above already handles; keep it.

  let sequenceCounter = 1;
  for (let blockIdx = 0; blockIdx < rawBlocks.length; blockIdx++) {
    const block = rawBlocks[blockIdx];
    const lines = block.split("\n");
    if (lines.length < 2) {
      issues.push({ severity: "warning", message: `Bloco ${blockIdx+1}: poucas linhas, ignorado.` , line: blockIdx+1, code: "too_few_lines", block: blockIdx+1 });
      continue;
    }

    let idxLine = 0;
    let seq = sequenceCounter;
    let hasExplicitIndex = false;

    // First line may be index
    const firstTrim = lines[0].trim();
    if (/^\d+$/.test(firstTrim)) {
      seq = parseInt(firstTrim, 10);
      hasExplicitIndex = true;
      idxLine = 1;
      if (lines.length < 2) {
        issues.push({ severity: "recoverable", sequence: seq, message: "Bloco sem timestamp.", code: "no_timestamp" });
        continue;
      }
    } else {
      // No index, treat first line as timestamp candidate
      // sequence will be auto-increment
    }

    // Next line should be timestamp
    const tsLine = (lines[idxLine] ?? "").trim();
    const tsMatch = tsLine.match(/^(.+?)\s*-->\s*(.+)$/);
    if (!tsMatch) {
      issues.push({ severity: "fatal", sequence: seq, message: `Timestamp inválido: "${tsLine}"`, code: "invalid_timestamp", ts: tsLine });
      continue;
    }
    const start = parseTimecode(tsMatch[1].trim());
    const end = parseTimecode(tsMatch[2].trim());
    if (start === null || end === null) {
      issues.push({ severity: "fatal", sequence: seq, message: `Timestamp inválido: "${tsLine}"`, code: "invalid_timestamp", ts: tsLine });
      continue;
    }
    if (end <= start) {
      issues.push({ severity: "recoverable", sequence: seq, message: `Timestamp fim <= início: "${tsLine}"`, code: "end_before_start", ts: tsLine });
      // still accept but warn
    }

    // Remaining lines are text (may be empty text = warning)
    const textLines = lines.slice(idxLine + 1);
    // If textLines empty -> empty subtitle
    if (textLines.length === 0 || textLines.join("").trim() === "") {
      issues.push({ severity: "warning", sequence: seq, message: "Legenda vazia.", code: "empty_subtitle" });
    }
    const rawText = textLines.join("\n");

    // Check ordering issue
    if (!hasExplicitIndex && seq !== sequenceCounter) {
      // not fatal
    }

    // Check duplicate sequence
    if (entries.some(e=>e.sequence===seq && hasExplicitIndex)) {
      issues.push({ severity: "warning", sequence: seq, message: `Índice duplicado: ${seq}`, code: "duplicate_index", index: seq });
    }

    const entry: SubtitleEntry = {
      id: nanoid(10),
      sequence: hasExplicitIndex ? seq : sequenceCounter,
      startTime: start,
      endTime: end,
      rawText,
      translatedText: null,
      status: "PENDING",
      metadata: buildMetadata(start,end,rawText),
    };
    entries.push(entry);
    sequenceCounter = (hasExplicitIndex ? Math.max(sequenceCounter, seq+1) : sequenceCounter+1);
  }

  // Post-validation
  if (entries.length === 0) {
    if (!issues.some(i=>i.severity==="fatal")) {
      issues.push({ severity: "fatal", message: "Nenhuma legenda válida encontrada.", code: "no_valid_subtitles" });
    }
    return { entries, issues, hasFatal: true };
  }

  // Sort by sequence
  entries.sort((a,b)=>a.sequence-b.sequence);

  // Check consecutive ordering warnings
  for (let i=1;i<entries.length;i++){
    if (entries[i].startTime < entries[i-1].endTime) {
      issues.push({ severity: "warning", sequence: entries[i].sequence, message: "Sobreposição de tempo com legenda anterior.", code: "overlap" });
    }
  }

  const hasFatal = issues.some(i=>i.severity==="fatal");
  return { entries, issues, hasFatal };
}

export function formatParseIssues(issues: ParseIssue[]): string {
  return issues.map(i=> `${i.severity.toUpperCase()}${i.sequence? ` #${i.sequence}`:""}: ${i.message}`).join("\n");
}
