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
  if (!translatedPlain || !translatedPlain.trim()) return original;
  
  // If translated text already has tags and they are balanced, accept it directly
  if (hasTags(translatedPlain) && balancedTags(translatedPlain)) {
    return translatedPlain;
  }

  // If original had a single wrapping tag pair like <i>...</i> and translation stripped it, re-wrap
  const trimmedOrig = original.trim();
  const wrapMatch = trimmedOrig.match(/^<([a-zA-Z]+)[^>]*>([\s\S]*?)<\/\1>$/);
  if (wrapMatch && !hasTags(translatedPlain)) {
    const openTag = trimmedOrig.slice(0, trimmedOrig.indexOf(">") + 1);
    const closeTag = trimmedOrig.slice(trimmedOrig.lastIndexOf("<"));
    return `${openTag}${translatedPlain}${closeTag}`;
  }

  // If translation has unbalanced tags, fallback to stripped text
  if (hasTags(translatedPlain) && !balancedTags(translatedPlain)) {
    return extractTranslatable(translatedPlain);
  }

  return translatedPlain;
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
// por sentinelas; o prompt instrui que ⟦PH_n⟧ e tags HTML devem ser preservadas.
export function prepareForTranslation(rawText: string): { textForLLM: string; placeholders: Placeholder[] } {
  const { safe, map } = extractPlaceholders(rawText);
  return { textForLLM: safe, placeholders: map };
}

export function restoreAfterTranslation(translated: string, placeholders: Placeholder[]): string {
  return restorePlaceholders(translated, placeholders);
}
