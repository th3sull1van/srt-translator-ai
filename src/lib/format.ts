export function formatMs(ms:number){
  const s=Math.floor(ms/1000);
  const hh=String(Math.floor(s/3600)).padStart(2,"0");
  const mm=String(Math.floor((s%3600)/60)).padStart(2,"0");
  const ss=String(s%60).padStart(2,"0");
  return `${hh}:${mm}:${ss}`;
}
export function formatDuration(ms:number){
  const s=Math.floor(ms/1000);
  if(s<60) return `${s}s`;
  const m=Math.floor(s/60);
  const rem=s%60;
  return `${m}m ${rem}s`;
}
export function formatDurationShort(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h) return `${h}h ${m}m ${s}s`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}
export function formatEta(ms: number | null): string {
  if (ms == null || !isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return "<1s";
  return formatDurationShort(ms);
}
export function maskKey(k:string){ if(!k) return ""; if(k.length<=8) return "•".repeat(k.length); return "sk-"+ "•".repeat(16)+k.slice(-4); }
