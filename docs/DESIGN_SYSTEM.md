# Design System — SRT Subtitle Translator

Version: 1.3 — Tailwind as an internal DS dependency; pages use only components.

## Principles
- Pages and features import from `@/components/ui/*`, `@/components/ds/*`, `@/lib/status` and **do not write Tailwind className** (flex, grid, rounded, gap, etc.).
- Tailwind is an implementation detail of primitives: `Button`, `Card`, `Badge`, `StatusBadge`, `Stack`, `Cluster`, `Grid`, `Box`, `Container`, `Divider`.
- When a new layout is needed, extend the DS (new variant/prop), don't paste className into the page.
- Tokens and dark mode centralized in `src/app/globals.css` (HSL + color-scheme light/dark in neutral gray).

## Tokens (globals.css)
- Radius 0.75rem; tokens --background/--foreground/--card/--primary/--secondary/--muted/--accent/--destructive/--border/--input/--ring/--popover; dark in neutral gray (0 0% ...).

## Primitives
### Button (ui/button.tsx)
- Variants default/outline (same unified outline look) /ghost/destructive; sizes default/sm/lg/icon. All non-destructive buttons use outline pill `rounded-full gap-1.5` with lucide icon on the left.
### Card (ui/card.tsx)
- rounded-xl border bg-card p-5 shadow-sm + CardHeader/Title/Description
### Badge (ui/badge.tsx)
- rounded-full border px-2.5 py-0.5 + InfoBadge (pill with icon)
### StatusBadge (lib/status.tsx)
- Color + icon per status (PENDING slate/Clock ... EDITED cyan/Pencil), with animated icon in TRANSLATING.
### Stack / Cluster / Grid / Box / Container / Divider (components/ds/*)
- Stack(gap xs-xl) — flex column; Cluster(gap, align, justify) — row with wrap; Grid(cols, colsSm, colsLg, gap) — grid; Box(variant default/card/muted/ghost) — container; Container — max-w-7xl centered; Divider — hr.
- Usage: `<Stack gap="md"><Cluster gap="sm"><Badge>…` instead of `<div className="flex gap-3 …">`.

## Layout
- Header: sticky top-0 border-b bg-background/70 backdrop-blur-xl; logo rounded-lg primary; Locale+Theme toggles.
- Footer: border-t + dot primary/50.
- Content inside Container + Stack.

## I18n
- Context i18n/context.tsx + dictionaries i18n/dictionaries.ts (pt-BR/en), LocaleToggle PT-BR/EN.

## Rules
- Do not use Tailwind utility className directly in pages; use DS component with props.
- Every status via colored StatusBadge, never raw text.
- Session badges on a single line (flex-nowrap overflow-hidden, truncate).
