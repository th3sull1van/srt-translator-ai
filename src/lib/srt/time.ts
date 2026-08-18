export function parseTimecode(tc: string): number | null {
  // 00:12:33,200 or 00:12:33.200
  const m = tc.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!m) return null;
  const hh = parseInt(m[1],10), mm = parseInt(m[2],10), ss = parseInt(m[3],10);
  let ms = parseInt(m[4].padEnd(3,"0"),10);
  if (mm>59 || ss>59) return null;
  return ((hh*3600+mm*60+ss)*1000)+ms;
}
export function formatTimecode(ms: number): string {
  const totalSec = Math.floor(ms/1000);
  const milli = ms % 1000;
  const hh = Math.floor(totalSec/3600);
  const mm = Math.floor((totalSec%3600)/60);
  const ss = totalSec%60;
  return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")},${String(milli).padStart(3,"0")}`;
}
export function isValidOrder(start:number,end:number){ return end>start; }
