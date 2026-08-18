# Design System — Tradutor de Legendas

Versão: 1.3 — Tailwind como dependência interna do DS; páginas usam só componentes.

## Princípios
- Páginas e features importam de `@/components/ui/*`, `@/components/ds/*`, `@/lib/status` e **não escrevem className com Tailwind** (flex, grid, rounded, gap, etc.).
- Tailwind é detalhe de implementação dos primitives: `Button`, `Card`, `Badge`, `StatusBadge`, `Stack`, `Cluster`, `Grid`, `Box`, `Container`, `Divider`.
- Quem precisar de layout novo, estende o DS (nova variante/prop), não cola className na página.
- Tokens e dark mode centralizados em `src/app/globals.css` (HSL + color-scheme light/dark em tons de cinza).

## Tokens (globals.css)
- Radius 0.75rem; tokens --background/--foreground/--card/--primary/--secondary/--muted/--accent/--destructive/--border/--input/--ring/--popover; dark em cinza neutro (0 0% ...).

## Primitivos
### Button (ui/button.tsx)
- Variantes default/outline (mesmo visual outline unificado) /ghost/destructive; sizes default/sm/lg/icon. Todos os botões não-destrutivos usam outline pill `rounded-full gap-1.5` com ícone lucide à esquerda.
### Card (ui/card.tsx)
- rounded-xl border bg-card p-5 shadow-sm + CardHeader/Title/Description
### Badge (ui/badge.tsx)
- rounded-full border px-2.5 py-0.5 + InfoBadge (pill com ícone)
### StatusBadge (lib/status.tsx)
- Cor + ícone por status (PENDING slat/Clock ... EDITED cyan/Pencil), com ícone animado em TRANSLATING.
### Stack / Cluster / Grid / Box / Container / Divider (components/ds/*)
- Stack(gap xs-xl) — coluna flex; Cluster(gap, align, justify) — linha com wrap; Grid(cols, colsSm, colsLg, gap) — grade; Box(variant default/card/muted/ghost) — container; Container — max-w-7xl centrado; Divider — hr.
- Uso: `<Stack gap="md"><Cluster gap="sm"><Badge>…` em vez de `<div className="flex gap-3 …">`.

## Layout
- Header: sticky top-0 border-b bg-background/70 backdrop-blur-xl; logo rounded-lg primary; Locale+Theme toggles.
- Footer: border-t + dot primary/50.
- Conteúdo dentro de Container + Stack.

## I18n
- Context i18n/context.tsx + dictionaries i18n/dictionaries.ts (pt-BR/en), LocaleToggle PT-BR/EN.

## Regras
- Não usar className com utilitários Tailwind diretamente nas páginas; usar componente do DS com props.
- Todo status via StatusBadge colorido, nunca texto cru.
- Badges de sessão em linha única (flex-nowrap overflow-hidden, truncate).
