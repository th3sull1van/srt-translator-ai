export function estimateTokens(text: string): number {
  // heuristic: ~4 chars per token for latin; ~1 token per 1.5 CJK chars
  if (!text) return 0;
  const cjk = (text.match(/[\u3400-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/g)||[]).length;
  const rest = text.length - cjk;
  return Math.ceil(cjk/1.5 + rest/4);
}

export function estimateTokensForEntries(entries: { rawText: string }[]): number {
  return entries.reduce((s,e)=> s + estimateTokens(e.rawText) + 4, 0);
}

export function formatApprox(n: number, locale = "pt-BR"): string {
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return "≈ " + fmt.format(n);
}
