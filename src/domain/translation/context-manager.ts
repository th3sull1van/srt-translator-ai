import type { SubtitleEntry } from "@/types";
import { estimateTokens } from "@/lib/tokens/estimate";

export function buildContext(
  all: SubtitleEntry[],
  batchStart: number,
  batchEnd: number,
  cfg: { before: number; after: number; maxTokens?: number }
){
  let before = all.slice(Math.max(0, batchStart - cfg.before), batchStart).map(e=> ({ id: e.id, original: e.rawText, translation: e.translatedText ?? undefined }));
  let after = all.slice(batchEnd+1, batchEnd+1+cfg.after).map(e=> ({ id: e.id, original: e.rawText }));
  if (cfg.maxTokens) {
    let tokens = [...before, ...after].reduce((s,c)=> s + estimateTokens(c.original), 0);
    while (tokens > cfg.maxTokens && (before.length>2 || after.length>1)) {
      if (after.length>1) { tokens -= estimateTokens(after[after.length-1].original); after.pop(); }
      else if (before.length>2) { tokens -= estimateTokens(before[0].original); before.shift(); }
      else break;
    }
  }
  return { before, after };
}
