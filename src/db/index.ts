import "server-only";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

function getDbPath(): string {
  return process.env.DATABASE_URL || "./data.db";
}

function createDrizzle() {
  const path = getDbPath();
  const sqlite = new DatabaseSync(path);

  try { sqlite.exec("PRAGMA journal_mode=WAL;"); } catch {}
  try { sqlite.exec("PRAGMA foreign_keys=ON;"); } catch {}

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS providers (id TEXT PRIMARY KEY, name TEXT NOT NULL, base_url TEXT NOT NULL, api_key TEXT NOT NULL, default_model TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, source_filename TEXT NOT NULL, source_lang TEXT NOT NULL DEFAULT 'auto', target_lang TEXT NOT NULL, subtitle_count INTEGER NOT NULL DEFAULT 0, duration INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'PENDING', settings TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS subtitles (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, sequence INTEGER NOT NULL, start_time INTEGER NOT NULL, end_time INTEGER NOT NULL, raw_text TEXT NOT NULL, translated_text TEXT, status TEXT NOT NULL DEFAULT 'PENDING', metadata TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS translation_sessions (id TEXT PRIMARY KEY, name TEXT, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, provider_id TEXT REFERENCES providers(id), model TEXT NOT NULL, source_lang TEXT NOT NULL, target_lang TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', progress TEXT, token_usage TEXT, estimated_cost REAL DEFAULT 0, cost_limit REAL, settings TEXT, prompt_version TEXT NOT NULL DEFAULT 'v1', concurrency INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, started_at TEXT, completed_at TEXT, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS translation_batches (id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES translation_sessions(id) ON DELETE CASCADE, batch_number INTEGER NOT NULL, start_sequence INTEGER NOT NULL, end_sequence INTEGER NOT NULL, subtitle_ids TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', attempts INTEGER NOT NULL DEFAULT 0, input_tokens INTEGER, output_tokens INTEGER, latency INTEGER, error TEXT, started_at TEXT, completed_at TEXT);
    CREATE TABLE IF NOT EXISTS glossaries (id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS glossary_entries (id TEXT PRIMARY KEY, glossary_id TEXT NOT NULL REFERENCES glossaries(id) ON DELETE CASCADE, source_term TEXT NOT NULL, target_term TEXT NOT NULL, notes TEXT, priority INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS translation_memory (id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE, source_text TEXT NOT NULL, translated_text TEXT NOT NULL, source_lang TEXT NOT NULL, target_lang TEXT NOT NULL, model TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, session_id TEXT REFERENCES translation_sessions(id) ON DELETE CASCADE, project_id TEXT REFERENCES projects(id), type TEXT NOT NULL, payload TEXT, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_subtitles_project ON subtitles(project_id);
    CREATE INDEX IF NOT EXISTS idx_batches_session ON translation_batches(session_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_project ON translation_sessions(project_id);
  `);

  // Migrate legacy price columns if they exist (drop silently if present — keep schema lean, price not needed per request)
  try { sqlite.exec("ALTER TABLE providers DROP COLUMN input_price_per_million"); } catch {}
  try { sqlite.exec("ALTER TABLE providers DROP COLUMN output_price_per_million"); } catch {}
  try { sqlite.exec("ALTER TABLE providers DROP COLUMN cached_input_price_per_million"); } catch {}
  try { sqlite.exec("ALTER TABLE translation_sessions ADD COLUMN name TEXT"); } catch {}
  // Backfill legacy sessions without name: Sessão #N per project (by createdAt order)
  try {
    const rows = sqlite.prepare("SELECT id, project_id, name FROM translation_sessions WHERE name IS NULL ORDER BY project_id, created_at").all() as any[];
    const counts = new Map<string, number>();
    for (const r of rows) {
      const cur = (counts.get(r.project_id) ?? 0) + 1;
      // Count existing named sessions for that project to avoid collision
      const existing = sqlite.prepare("SELECT COUNT(*) as c FROM translation_sessions WHERE project_id = ? AND name IS NOT NULL").get(r.project_id) as any;
      const offset = existing ? existing.c : 0;
      const n = offset + cur;
      sqlite.prepare("UPDATE translation_sessions SET name = ? WHERE id = ?").run(`Sessão #${n}`, r.id);
      counts.set(r.project_id, cur);
    }
  } catch { /* ignore backfill errors */ }

  // sqlite-proxy's mapResultRow accesses row[columnIndex] (array). node:sqlite returns plain objects,
  // so we must normalize to arrays via Object.values in SELECT order.
  const toArrayRows = (rows: Record<string, unknown>[]) => rows.map((r) => Object.values(r));

  const db = drizzle<typeof schema>(
    async (sql, params, method) => {
      if (method === "all") {
        const stmt = sqlite.prepare(sql);
        const rows = (stmt as any).all(...(params as any[])) as Record<string, unknown>[];
        return { rows: toArrayRows(rows) as unknown as typeof rows };
      }
      if (method === "get") {
        const stmt = sqlite.prepare(sql);
        const row = (stmt as any).get(...(params as any[])) as Record<string, unknown> | undefined;
        return { rows: row ? [Object.values(row)] as unknown as Record<string, unknown>[] : [] };
      }
      const stmt = sqlite.prepare(sql);
      (stmt as any).run(...(params as any[]));
      return { rows: [] };
    },
    async (batch) => {
      const results: { rows: unknown[] }[] = [];
      for (const { sql, params, method } of batch) {
        const stmt = sqlite.prepare(sql);
        if (method === "all" || method === "values") {
          const rows = (stmt as any).all(...(params as any[])) as Record<string, unknown>[];
          results.push({ rows: rows.map((r) => Object.values(r)) });
        } else if (method === "get") {
          const row = (stmt as any).get(...(params as any[])) as Record<string, unknown> | undefined;
          results.push({ rows: row ? [Object.values(row)] : [] });
        } else {
          (stmt as any).run(...(params as any[]));
          results.push({ rows: [] });
        }
      }
      return results as { rows: never[] }[];
    },
    { schema, logger: false }
  );
  return db;
}

export function getDb() {
  if (dbInstance) return dbInstance;
  dbInstance = createDrizzle();
  return dbInstance;
}

export type AppDb = ReturnType<typeof getDb>;