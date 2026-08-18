# SRT Subtitle Translator with AI

Smart translation of `.srt` files using models via **OpenAI-compatible** APIs (OpenAI, Groq, Together, LM Studio, etc.).

Deterministic pipeline — the LLM never rebuilds the SRT:

`SRT File → Parser → Internal Model → Batch Manager → Context Manager → LLM → Validator → Persistence → Serializer → .srt`

Next.js 16 · React 19 · Tailwind v4 + shadcn/ui · SQLite (node:sqlite) + Drizzle ORM · i18n pt-BR/en · dark mode (neutral gray, follows OS)

> **Português:** see [README.pt-BR.md](README.pt-BR.md)

---

## Features

- Imports `.srt` (UTF-8/BOM, CRLF/LF), validates with `fatal | recoverable | warning` and blocks translation on fatal errors.
- Preserves tags `<i>/<b>/<u>/<font>`, line breaks, `♪`, SDH `[door closes]` and technical placeholders `{an8}`, `{{var}}`, `%s` (sentinels `⟦PH_n⟧`).
- Token-based batching + ContextWindowManager, configurable before/after context, retry with backoff/jitter.
- Structured response `{ translations: [{id, text}] }` with zero-trust validator + repair for missing IDs.
- Persistence + idempotent checkpoint; pause/cancel/resume without losing translated content.
- Optional hash-based batch cache, concurrency 1–16, SSE for progress (tok/s, ETA per batch/total).
- Side-by-side editor with search/replace, undo/redo, filters and shortcuts; exports `.srt` as UTF-8/BOM without overwriting the original.
- i18n pt-BR/en (auto-detection + PT-BR/EN toggle), colored StatusBadge, InfoBadge and Design System at `docs/DESIGN_SYSTEM.md`.

## Requirements

- Node.js 20+ (tested on 24), npm
- An OpenAI-compatible API (`baseUrl` + `apiKey` + `model`)

## Getting Started

```bash
npm install --cache .\_npmcache --ignore-scripts   # workaround for AV/cache EPERM on Windows
npm run dev   # http://localhost:3000 (Next 16 Turbopack)
```

If `npm install` fails with `EPERM` on `npm-cache/_cacache/tmp`, always use `--cache .\_npmcache` or add an antivirus exception for `npm-cache`.

## Configuration

1. Open **Settings** and register a provider (`Base URL`, `API Key`, `Default Model`) → **Test Connection** → **List Models**.
2. On the project page use **Start Translation** (provider, model, style, priority, concurrency, glossary).

API Keys stay server-only, masked in the UI (`sk-••••…1234`), never in logs or in the SRT.

## Scripts

```bash
npm run dev        # dev (Turbopack)
npm run build      # production build
npm run start      # serve production
npm run lint       # eslint
npm test           # run test suite with vitest
npm run db:generate # drizzle-kit generate
npm run db:migrate  # tsx src/db/migrate.ts (tables are created via CREATE TABLE IF NOT EXISTS on first access)
```

## Project Structure

```
src/
├── app/                      # App Router
│   ├── layout.tsx / page.tsx
│   ├── projects/[id]/        # Project detail + editor
│   ├── settings/             # Provider settings
│   └── api/                  # projects, providers, translations
├── components/
│   ├── ui/                   # shadcn (Button, Card, Badge, Select, Tooltip…)
│   └── ds/                   # Stack, Cluster, Grid, Box, Container
├── db/
│   ├── schema.ts             # Drizzle schema
│   └── index.ts              # node:sqlite via sqlite-proxy
├── domain/                   # subtitle, translation, project
├── application/              # translation runner, services
├── infrastructure/llm/       # OpenAI-compatible provider
└── lib/srt/                  # parser, serializer, markup
tests/                        # Automated unit & integration tests (vitest)
```

## Agent Law

See [AGENTS.md](AGENTS.md).

## License

MIT — see `LICENSE`.