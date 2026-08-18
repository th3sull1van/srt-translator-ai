export interface ValidationResult { ok: boolean; errors: string[]; }
export function validateTranslationResponse(raw: { translations: { id:string; text:string }[] }, expectedIds: string[]): ValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") { errors.push("Resposta não é objeto."); return { ok:false, errors }; }
  if (!Array.isArray(raw.translations)) { errors.push("Campo 'translations' ausente ou não é array."); return { ok:false, errors }; }
  const seen = new Set<string>();
  const gotIds = new Set<string>();
  for (const t of raw.translations) {
    if (!t || typeof t.id!=="string" || typeof t.text!=="string") { errors.push(`Entrada inválida: ${JSON.stringify(t)}`); continue; }
    if (!expectedIds.includes(t.id)) errors.push(`ID inesperado: ${t.id}`);
    if (seen.has(t.id)) errors.push(`ID duplicado: ${t.id}`);
    seen.add(t.id); gotIds.add(t.id);
    if (!t.text.trim()) errors.push(`Texto vazio para id ${t.id}`);
  }
  for (const id of expectedIds) if (!gotIds.has(id)) errors.push(`ID faltando: ${id}`);
  return { ok: errors.length===0, errors };
}
