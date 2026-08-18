# Tradutor de Legendas SRT com IA

Tradução inteligente de arquivos `.srt` com modelos via APIs **OpenAI-compatible** (OpenAI, Groq, Together, LM Studio, etc.).

Pipeline determinística — o LLM nunca reconstrói o SRT:

`Arquivo SRT → Parser → Modelo interno → Batch Manager → Context Manager → LLM → Validator → Persistência → Serializer → .srt`

Next.js 16 · React 19 · Tailwind v4 + shadcn/ui · SQLite (node:sqlite) + Drizzle ORM · i18n pt-BR/en · dark mode (cinza neutro, segue o SO)

---

## Funcionalidades

- Importa `.srt` (UTF-8/BOM, CRLF/LF), valida com `fatal | recoverable | warning` e bloqueia tradução com erro fatal.
- Preserva tags `<i>/<b>/<u>/<font>`, quebras, `♪`, SDH `[door closes]` e placeholders técnicos `{an8}`, `{{var}}`, `%s` (sentinelas `⟦PH_n⟧`).
- Batch por tokens + ContextWindowManager, contexto antes/depois configurável, retry com backoff/jitter.
- Resposta estruturada `{ translations: [{id, text}] }` com validator zero-trust + repair por IDs faltantes.
- Persistência + checkpoint idempotente; pausar/cancelar/retomar sem perder traduzido.
- Cache opcional por hash do lote, concorrência 1–16, SSE para progresso (tok/s, ETA por lote/total).
- Editor lado a lado com busca/replace, undo/redo, filtros e atalhos; exporta `.srt` UTF-8/BOM sem sobrescrever original.
- i18n pt-BR/en (detecção + toggle PT-BR/EN), StatusBadge coloridos, InfoBadge e Design System em `docs/DESIGN_SYSTEM.md`.

## Requisitos

- Node.js 20+ (testado em 24), npm
- Uma API compatível OpenAI (`baseUrl` + `apiKey` + `model`)

## Como rodar

```bash
npm install --cache .\_npmcache --ignore-scripts   # workaround para EPERM do AV/cache no Windows
npm run dev   # http://localhost:3000 (Next 16 Turbopack)
```

Se o `npm install` falhar com `EPERM` em `npm-cache/_cacache/tmp`, use sempre `--cache .\_npmcache` ou adicione exceção do antivírus para `npm-cache`.

## Configuração

1. Abra **Configurações** e cadastre um provider (`Base URL`, `API Key`, `Modelo padrão`) → **Testar conexão** → **Listar modelos**.
2. Na página do projeto use **Iniciar tradução** (provider, modelo, estilo, prioridade, concorrência, glossário).

API Keys ficam só no servidor, mascaradas na UI (`sk-••••…1234`), nunca em logs ou no SRT.

## Scripts

```bash
npm run dev        # dev (Turbopack)
npm run build      # build de produção
npm run start      # serve produção
npm run lint       # eslint
npm test           # executa suíte de testes com vitest
npm run db:generate # drizzle-kit generate
npm run db:migrate  # tsx src/db/migrate.ts (tabelas são criadas via CREATE TABLE IF NOT EXISTS no primeiro acesso)
```

## Estrutura

```
src/
├── app/                      # App Router
│   ├── layout.tsx / page.tsx
│   ├── projects/[id]/        # Detalhe do projeto + editor
│   ├── settings/             # Configuração de providers
│   └── api/                  # projects, providers, translations
├── components/
│   ├── ui/                   # shadcn (Button, Card, Badge, Select, Tooltip…)
│   └── ds/                   # Stack, Cluster, Grid, Box, Container
├── db/
│   ├── schema.ts             # Schema Drizzle
│   └── index.ts              # node:sqlite via sqlite-proxy
├── domain/                   # subtitle, translation, project
├── application/              # runner de tradução, serviços
├── infrastructure/llm/       # provider OpenAI-compatible
└── lib/srt/                  # parser, serializer, markup
tests/                        # Testes automatizados de unidade e integração (vitest)
```

## Licença

MIT — veja `LICENSE`.