"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { dictionaries, type Locale, type Dictionary } from "./dictionaries";

type Ctx = {
  locale: Locale;
  dict: Dictionary;
  setLocale: (l: Locale) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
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

function getAt(obj: any, path: string): string | undefined {
  const parts = path.split(".");
  let cur: any = obj;
  for (const p of parts) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return typeof cur === "string" ? cur : undefined;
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
    try { document.documentElement.lang = l; } catch {}
  }, []);

  const dict = dictionaries[locale] ?? dictionaries["pt-BR"];

  const t = useCallback((path: string, vars?: Record<string, string | number>) => {
    const raw = getAt(dict, path) ?? getAt(dictionaries["pt-BR"], path) ?? path;
    if (!vars) return raw;
    return Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), raw);
  }, [dict]);

  return <I18nContext.Provider value={{ locale, dict, setLocale, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function useLocale() {
  return useI18n().locale;
}
