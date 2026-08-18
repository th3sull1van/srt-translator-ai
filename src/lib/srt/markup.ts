export type Segment = { type: "tag" | "text"; value: string };

// Tags SRT/ASS/HTML que são formatação — preservadas como tags
const TAG_RE = /(<\/?[a-zA-Z][^>]*>)/g;
const SIMPLE_TAGS = new Set(["i","b","u","font","c","ruby","rt"]);

// ——— Placeholders ———
// Trechos que NÃO são linguagem natural e devem voltar idênticos:
//  {an8} / {\an1} / {\pos(…)}  (ASS override), {{var}}, {0}, {count}, %s / %d etc.
// O LLM tende a quebrar/traduzir esses marcadores — então substituímos por sentinelas
// antes de enviar e restauramos depois.
const ASS_PLACEHOLDER_RE = /\{[^}]*\}/g;            // {an8}, {\an1}, {\pos(10,20)} — qualquer {…}
const TEMPLATE_PLACEHOLDER_RE = /\{\{[^}]*\}\}/g; // {{var}}
const CURLY_PLACEHOLDER_RE = /\{[^}\n]{0,20}\}/g;  // fallback curto: {0}, {count} (evita pegar frases)
const PRINTF_RE = /%(?:\d+\$)?[sdif]/g;              // %s, %d, %1$s

type Placeholder = { sentinel: string; original: string };

function extractPlaceholders(text: string): { safe: string; map: Placeholder[] } {
  const map: Placeholder[] = [];
  let idx = 0;
  const sentinel = () => `⟦PH_${idx++}⟧`;
  let safe = text;

  // Ordem: {{ }} antes de { }, para não quebrar {{x}} em duas
  const patterns: RegExp[] = [TEMPLATE_PLACEHOLDER_RE, ASS_PLACEHOLDER_RE, PRINTF_RE];

  for (const re of patterns) {
    safe = safe.replace(re, (m) => {
      const s = sentinel();
      map.push({ sentinel: s, original: m });
      return s;
    });
  }
  return { safe, map };
}

function restorePlaceholders(text: string, map: Placeholder[]): string {
  let out = text;
  for (const { sentinel, original } of map) {
    out = out.split(sentinel).join(original);
  }
  return out;
}

// Re-export para uso no runner/prompt (útil para testes)
export { extractPlaceholders, restorePlaceholders };

export function splitMarkup(input: string): Segment[] {
  const parts = input.split(TAG_RE);
  return parts.filter(p=>p!=="").map(p=> {
    const t = (p.startsWith("<") && p.endsWith(">") ? "tag" : "text") as Segment["type"];
    return { type: t, value: p };
  });
}

export function extractTranslatable(input: string): string {
  return splitMarkup(input).filter(s=>s.type==="text").join("");
}

export function rebuildWithTranslation(original: string, translatedPlain: string): string {
  // Placeholders que estavam no original devem ser restaurados no traduzido
  // (caso o LLM tenha removido/alterado o sentinel — fazemos best-effort)
  // Extraímos do original para saber quais sentinelas esperar; restaurar é no nível do batch (ver split)
  const segs = splitMarkup(original);
  const textSegs = segs.filter(s=>s.type==="text");
  if (textSegs.length===0) return original;
  if (textSegs.length===1) {
    const idx = segs.findIndex(s=>s.type==="text");
    return segs.map((s,i)=> i===idx ? translatedPlain : s.value).join("");
  }
  let first = true;
  return segs.map(s=> {
    if (s.type==="tag") return s.value;
    if (first) { first=false; return translatedPlain; }
    return "";
  }).join("");
}

export function balancedTags(text: string): boolean {
  const stack: string[] = [];
  const re = /<\/?([a-zA-Z]+)[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m=re.exec(text))){
    const full=m[0], tag=m[1].toLowerCase();
    if (!SIMPLE_TAGS.has(tag)) continue;
    if (full.startsWith("</")) {
      if (stack[stack.length-1]===tag) stack.pop();
      else return false;
    } else if (!full.endsWith("/>")) {
      stack.push(tag);
    }
  }
  return stack.length===0;
}

export function hasTags(text:string){ return /<[a-zA-Z][^>]*>/.test(text); }
export function hasMusic(text:string){ return text.includes("♪") || text.includes("♫"); }
export function hasSDH(text:string){ return /\[[^\]]+\]|\([^)]+\)/.test(text); }

// Helpers para uso no runner: prepara o texto que vai ao LLM substituindo placeholders
// por sentinelas; o prompt deve instruir que ⟦PH_n⟧ é intocável.
export function prepareForTranslation(rawText: string): { textForLLM: string; placeholders: Placeholder[] } {
  // Primeiro separa tags, só placeholders dentro de segmentos de texto são substituídos
  const segs = splitMarkup(rawText);
  const outSegs: string[] = [];
  const all: Placeholder[] = [];
  let globalOffset = 0;
  for (const s of segs) {
    if (s.type === "tag") { outSegs.push(s.value); continue; }
    const { safe, map } = extractPlaceholders(s.value);
    // shift sentinel índices para serem globais únicos (já são, mas garante)
    const shifted = map.map(m => {
      const orig = m.sentinel;
      const global = `⟦PH_${globalOffset++}⟧`;
      return { sentinel: global, original: m.original, local: orig } as any;
    });
    let segSafe = safe;
    for (const mm of shifted) {
      segSafe = segSafe.split((mm as any).local).join(mm.sentinel);
      all.push({ sentinel: mm.sentinel, original: mm.original });
    }
    outSegs.push(segSafe);
  }
  // Reconstrói mas só o texto vai ao LLM; tags ficam fora. Para o LLM, enviamos extraído:
  const textForLLM = outSegs.filter((_,i)=> segs[i]?.type==="text").join("");
  // Na prática o runner deve usar esse textForLLM por entrada e mapear de volta após tradução
  return { textForLLM, placeholders: all };
}

export function restoreAfterTranslation(translated: string, placeholders: Placeholder[]): string {
  return restorePlaceholders(translated, placeholders);
}
