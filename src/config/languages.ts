import type { Locale } from "@/i18n/dictionaries";

export const LANGUAGES = [
  { code: "auto", labelKey: "languages.auto" },
  { code: "en", labelKey: "languages.en" },
  { code: "pt-BR", labelKey: "languages.pt-BR" },
  { code: "pt", labelKey: "languages.pt" },
  { code: "es", labelKey: "languages.es" },
  { code: "fr", labelKey: "languages.fr" },
  { code: "de", labelKey: "languages.de" },
  { code: "ja", labelKey: "languages.ja" },
  { code: "ko", labelKey: "languages.ko" },
  { code: "it", labelKey: "languages.it" },
  { code: "zh", labelKey: "languages.zh" },
  { code: "ru", labelKey: "languages.ru" },
  { code: "ar", labelKey: "languages.ar" },
] as const;

export const TARGET_LANGUAGES = LANGUAGES.filter(l=>l.code!=="auto");

export function langLabel(code: string, t: (k:string)=>string){ 
  const entry = LANGUAGES.find(l=>l.code===code);
  if (!entry) return code;
  return t(entry.labelKey);
}
