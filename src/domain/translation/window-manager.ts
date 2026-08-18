import { estimateTokens } from "@/lib/tokens/estimate";

export function fitsContextWindow(args: { promptTokens: number; glossaryTokens: number; contextTokens: number; batchTokens: number; expectedOutputTokens: number; maxWindow: number; }): { ok: boolean; total: number; suggestion?: string } {
  const total = args.promptTokens + args.glossaryTokens + args.contextTokens + args.batchTokens + args.expectedOutputTokens;
  if (total <= args.maxWindow) return { ok:true, total };
  if (args.contextTokens > 0) return { ok:false, total, suggestion: "Reduzir contexto" };
  if (args.batchTokens > args.maxWindow * 0.4) return { ok:false, total, suggestion: "Reduzir lote" };
  return { ok:false, total, suggestion: "Reduzir contexto e lote" };
}

export function estimatePromptTokens(systemPrompt: string, userOverhead=200){ return estimateTokens(systemPrompt)+userOverhead; }
