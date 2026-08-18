export const RETRYABLE = new Set([408,409,425,429,500,502,503,504]);
export function isRetryable(err: any): boolean {
  if (err?.name==="TimeoutError" || err?.message?.includes("timeout")) return true;
  if (err?.message?.includes("ECONNRESET") || err?.message?.includes("fetch failed")) return true;
  const s = err?.status ?? err?.statusCode;
  if (s && RETRYABLE.has(Number(s))) return true;
  return false;
}
export function isPermanent(status?: number): boolean {
  return status===401 || status===403 || status===400 || status===404 || status===422;
}
export function backoff(attempt: number, baseMs=1000): number {
  const exp = baseMs * Math.pow(2, attempt);
  const jitter = Math.random()*0.3*exp;
  return Math.min(exp + jitter, 30000);
}
export async function sleep(ms:number){ return new Promise(r=>setTimeout(r,ms)); }
