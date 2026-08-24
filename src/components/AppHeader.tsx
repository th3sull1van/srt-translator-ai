"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { LocaleToggle } from "@/components/LocaleToggle"
import { ThemeToggle } from "@/components/ThemeToggle"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useI18n } from "@/i18n/context"
import { cn } from "@/lib/utils"

function Logo() {
  return (
    <span
      aria-hidden
      className="grid size-8 place-items-center rounded-md bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-sm"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M7 11h6" />
        <path d="M7 15h10" />
      </svg>
    </span>
  )
}

export function AppHeader() {
  const { t } = useI18n()
  const pathname = usePathname()
  const links = [
    { href: "/", label: t("nav.projects") },
    { href: "/settings", label: t("nav.settings") },
  ]
  return (
    <header className="sticky top-0 z-50 border-b glass">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-semibold tracking-tight"
        >
          <Logo />
          <span className="text-sm">{t("nav.appName")}</span>
        </Link>
        <nav className="ml-3 hidden items-center gap-0.5 sm:flex">
          {links.map((l) => {
            const active =
              l.href === "/"
                ? pathname === "/" || pathname.startsWith("/projects")
                : pathname.startsWith(l.href)
            return (
              <Button
                key={l.href}
                asChild
                variant="ghost"
                size="sm"
                className={cn(
                  "h-8 px-3 text-sm font-medium text-muted-foreground hover:text-foreground",
                  active && "bg-accent text-foreground"
                )}
              >
                <Link href={l.href}>{l.label}</Link>
              </Button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <LocaleToggle />
          <Separator orientation="vertical" className="mx-1 h-5" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

export function AppFooter() {
  const { t } = useI18n()
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 text-xs text-muted-foreground sm:px-6">
        <p className="font-medium tracking-tight">{t("nav.appName")}</p>
        <p className="font-mono text-[10px] tracking-wider text-muted-foreground/70">
          v0.1
        </p>
      </div>
    </footer>
  )
}
