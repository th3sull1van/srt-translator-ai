"use client";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { LocaleToggle } from "./LocaleToggle";
import { Container } from "@/components/ds";
import { useI18n } from "@/i18n/context";

export function AppHeader() {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-50 border-b bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <Container className="flex items-center justify-between py-3">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm group">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold shadow-sm group-hover:shadow-md transition-shadow">SRT</span>
          <span className="tracking-tight">{t("nav.appName")}</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/" className="rounded-lg px-3 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors">{t("nav.projects")}</Link>
          <Link href="/settings" className="rounded-lg px-3 py-1.5 hover:bg-accent hover:text-accent-foreground transition-colors">{t("nav.settings")}</Link>
          <span className="mx-1 h-5 w-px bg-border" aria-hidden />
          <LocaleToggle />
          <ThemeToggle />
        </nav>
      </Container>
    </header>
  );
}

export function AppFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t mt-12 py-5 text-center text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1 w-1 rounded-full bg-primary/50" aria-hidden />
        {t("home.footer")}
      </span>
    </footer>
  );
}