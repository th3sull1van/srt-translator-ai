import { balancedTags } from "@/lib/srt/markup";

export function validateExport(originalCount:number, exportedCount:number, entries:{ translatedText:string|null; rawText:string }[], serialized:string): string[] {
  const errors:string[]=[];
  if (originalCount!==exportedCount) errors.push(`Contagem divergente: ${originalCount} vs ${exportedCount}`);
  entries.forEach((e,i)=> { if (!e.translatedText || !e.translatedText.trim()) errors.push(`Legenda ${i+1} vazia após tradução`); if (e.translatedText && !balancedTags(e.translatedText)) errors.push(`Tags desbalanceadas na legenda ${i+1}`); });
  if (!serialized.includes("-->")) errors.push("SRT sem timestamps");
  return errors;
}
