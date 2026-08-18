"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/context";

type Theme = "auto" | "light" | "dark";

export function ThemeToggle() {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>("auto");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = (localStorage.getItem("theme") as Theme | null) ?? "auto";
    setTheme(stored);
  }, []);

  const cycle = () => {
    const next: Theme = theme === "auto" ? "light" : theme === "light" ? "dark" : "auto";
    setTheme(next);
    if (next === "auto") localStorage.removeItem("theme");
    else localStorage.setItem("theme", next);
    window.dispatchEvent(new Event("theme-change"));
  };

  if (!mounted) return <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={t("theme.label")}>○</Button>;

  const label = theme === "auto" ? t("theme.auto") : theme === "light" ? t("theme.light") : t("theme.dark");
  const icon = theme === "auto" ? "◐" : theme === "light" ? "☀" : "☾";

  return (
    <Button variant="ghost" size="sm" onClick={cycle} title={t("theme.title", { label })} aria-label={t("theme.current", { label })}>
      <span aria-hidden>{icon}</span>
      <span className="ml-1.5 hidden sm:inline text-xs">{label}</span>
    </Button>
  );
}
