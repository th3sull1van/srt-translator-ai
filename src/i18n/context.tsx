"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { dictionaries, type Locale, type Dictionary } from "./dictionaries";

type Ctx = {
  locale: Locale;
  dict: Dictionary;
  setLocale: (l: Locale) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
  /**
   * Format a count with the locale's plural rule.
   * Looks up `common.plural.<key>` (an array [singular, plural]) and the
   * locale-specific variant is selected via Intl.PluralRules.
   * If not found, returns `${n}`.
   */
  plural: (n: number, key: "project" | "provider" | "subtitle") => string;
};

const I18nContext = createContext<Ctx | null>(null);

const STORAGE_KEY = "locale";
const SUPPORTED: Locale[] = ["pt-BR", "en"];

function detect(): Locale {
  if (typeof navigator === "undefined") return "pt-BR";
  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("en")) return "en";
  return "pt-BR";
}

function getAt(obj: any, path: string): any {
  const parts = path.split(".");
  let cur: any = obj;
  for (const p of parts) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return cur;
}

/**
 * Very small ICU-style plural resolver for {count, plural, =0 {…} =1 {…} other {…}}.
 * Uses Intl.PluralRules. Falls back to "other" if a category is missing.
 */
function resolvePlural(template: string, count: number, locale: Locale): string {
  const rules = new Intl.PluralRules(locale === "pt-BR" ? "pt-BR" : "en-US");
  const cat = rules.select(count);
  // Try exact category first, then =N, then other
  const variants: Record<string, string> = {};
  // Parse segments: =0 {X} =1 {Y} other {Z}
  const re = /(=\d+|=zero|=one|=two|=few|=many|=other)\s*\{([^}]*)\}/g;
  let m: RegExpExecArray | null;
  let other = "";
  while ((m = re.exec(template)) !== null) {
    const key = m[1];
    const value = m[2];
    if (key === "other") other = value;
    variants[key] = value;
  }
  return (
    variants[`=${count}`] ??
    variants[cat] ??
    variants.other ??
    other ??
    template
  );
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt-BR");

  useEffect(() => {
    const stored = (localStorage.getItem(STORAGE_KEY) as Locale | null);
    if (stored && (SUPPORTED as string[]).includes(stored)) {
      setLocaleState(stored);
    } else {
      setLocaleState(detect());
    }
  }, []);

  useEffect(() => {
    try { document.documentElement.lang = locale; } catch {}
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch {}
    // Mirror to a cookie so server components (metadata, html lang) can read it.
    try {
      document.cookie = `locale=${encodeURIComponent(l)};path=/;max-age=31536000;samesite=lax`;
    } catch {}
    try { document.documentElement.lang = l; } catch {}
  }, []);

  const dict = dictionaries[locale] ?? dictionaries["pt-BR"];

  const t = useCallback((path: string, vars?: Record<string, string | number>) => {
    let raw = getAt(dict, path);
    if (raw == null) raw = getAt(dictionaries["pt-BR"], path) ?? path;
    let template = typeof raw === "string" ? raw : path;
    // Handle {count, plural, …}
    const pluralMatch = template.match(/\{(\w+),\s*plural,([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/);
    if (pluralMatch) {
      const varName = pluralMatch[1];
      const inner = pluralMatch[2];
      const n = Number(vars?.[varName] ?? 0);
      template = template.replace(pluralMatch[0], resolvePlural(inner, n, locale));
    }
    if (!vars) return template;
    return Object.entries(vars).reduce(
      (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
      template
    );
  }, [dict, locale]);

  const plural = useCallback(
    (n: number, key: "project" | "provider" | "subtitle") => {
      const variants = getAt(dict, `common.plural.${key}`) as
        | [string, string]
        | undefined;
      if (!variants || !Array.isArray(variants) || variants.length < 2) {
        return String(n);
      }
      const [singular, pluralForm] = variants;
      const rules = new Intl.PluralRules(locale === "pt-BR" ? "pt-BR" : "en-US");
      const word = rules.select(n) === "one" ? singular : pluralForm;
      // For Portuguese, "1 projeto" is the only case. For English, "1 project" / "2 projects".
      return `${n} ${word}`;
    },
    [dict, locale]
  );

  return <I18nContext.Provider value={{ locale, dict, setLocale, t, plural }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function useLocale() {
  return useI18n().locale;
}
