import { estimateTokens } from "@/lib/tokens/estimate";
import type { SubtitleEntry } from "@/types";

export interface BatchConfig { targetTokens: number; minSubtitles: number; maxSubtitles: number; }
export const DEFAULT_BATCH: BatchConfig = { targetTokens: 1800, minSubtitles: 6, maxSubtitles: 24 };

export interface BatchPlan { batches: { startIdx: number; endIdx: number; ids: string[] }[]; }

export function planBatches(entries: Pick<SubtitleEntry,"id"|"rawText">[], cfg: BatchConfig = DEFAULT_BATCH): BatchPlan {
  const batches: BatchPlan["batches"] = [];
  let i=0;
  while (i < entries.length) {
    let tokens=0; let j=i;
    while (j < entries.length && j - i < cfg.maxSubtitles) {
      const t = estimateTokens(entries[j].rawText) + 8; // overhead per subtitle
      if (tokens + t > cfg.targetTokens && j - i >= cfg.minSubtitles) break;
      tokens+=t; j++;
      if (tokens >= cfg.targetTokens && j - i >= cfg.minSubtitles) break;
    }
    if (j===i) j = Math.min(i+cfg.minSubtitles, entries.length);
    batches.push({ startIdx: i, endIdx: j-1, ids: entries.slice(i,j).map(e=>e.id) });
    i=j;
  }
  return { batches };
}
