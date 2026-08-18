import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// Providers
export const providers = sqliteTable("providers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  apiKey: text("api_key").notNull(),
  defaultModel: text("default_model").notNull(),
  enabled: integer("enabled").notNull().default(1),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Projects
export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  sourceFilename: text("source_filename").notNull(),
  sourceLang: text("source_lang").notNull().default("auto"),
  targetLang: text("target_lang").notNull(),
  subtitleCount: integer("subtitle_count").notNull().default(0),
  duration: integer("duration").notNull().default(0),
  status: text("status").notNull().default("PENDING"),
  settings: text("settings"), // JSON
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Subtitles (internal model)
export const subtitles = sqliteTable("subtitles", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  sequence: integer("sequence").notNull(),
  startTime: integer("start_time").notNull(),
  endTime: integer("end_time").notNull(),
  rawText: text("raw_text").notNull(),
  translatedText: text("translated_text"),
  status: text("status").notNull().default("PENDING"),
  metadata: text("metadata"), // JSON
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Translation Sessions
export const translationSessions = sqliteTable("translation_sessions", {
  id: text("id").primaryKey(),
  name: text("name"),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  providerId: text("provider_id").references(() => providers.id),
  model: text("model").notNull(),
  sourceLang: text("source_lang").notNull(),
  targetLang: text("target_lang").notNull(),
  status: text("status").notNull().default("PENDING"),
  progress: text("progress"), // JSON { completed, total, batchNumber }
  tokenUsage: text("token_usage"), // JSON
  estimatedCost: real("estimated_cost").default(0),
  costLimit: real("cost_limit"),
  settings: text("settings"), // JSON { profile, batchConfig, glossary }
  promptVersion: text("prompt_version").notNull().default("v1"),
  concurrency: integer("concurrency").notNull().default(1),
  createdAt: text("created_at").notNull(),
  startedAt: text("started_at"),
  completedAt: text("completed_at"),
  updatedAt: text("updated_at").notNull(),
});

// Translation Batches
export const translationBatches = sqliteTable("translation_batches", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull().references(() => translationSessions.id, { onDelete: "cascade" }),
  batchNumber: integer("batch_number").notNull(),
  startSequence: integer("start_sequence").notNull(),
  endSequence: integer("end_sequence").notNull(),
  subtitleIds: text("subtitle_ids").notNull(), // JSON array of ids
  status: text("status").notNull().default("PENDING"),
  attempts: integer("attempts").notNull().default(0),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  latency: integer("latency"),
  error: text("error"),
  startedAt: text("started_at"),
  completedAt: text("completed_at"),
});

// Glossaries
export const glossaries = sqliteTable("glossaries", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull(),
});

export const glossaryEntries = sqliteTable("glossary_entries", {
  id: text("id").primaryKey(),
  glossaryId: text("glossary_id").notNull().references(() => glossaries.id, { onDelete: "cascade" }),
  sourceTerm: text("source_term").notNull(),
  targetTerm: text("target_term").notNull(),
  notes: text("notes"),
  priority: integer("priority").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

// Translation Memory
export const translationMemory = sqliteTable("translation_memory", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, { onDelete: "cascade" }),
  sourceText: text("source_text").notNull(),
  translatedText: text("translated_text").notNull(),
  sourceLang: text("source_lang").notNull(),
  targetLang: text("target_lang").notNull(),
  model: text("model"),
  createdAt: text("created_at").notNull(),
});

// Events
export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").references(() => translationSessions.id, { onDelete: "cascade" }),
  projectId: text("project_id").references(() => projects.id),
  type: text("type").notNull(),
  payload: text("payload"), // JSON
  createdAt: text("created_at").notNull(),
});

export const projectsRelations = relations(projects, ({ many }) => ({
  subtitles: many(subtitles),
  sessions: many(translationSessions),
}));

export const subtitlesRelations = relations(subtitles, ({ one }) => ({
  project: one(projects, { fields: [subtitles.projectId], references: [projects.id] }),
}));

export const sessionsRelations = relations(translationSessions, ({ one, many }) => ({
  project: one(projects, { fields: [translationSessions.projectId], references: [projects.id] }),
  provider: one(providers, { fields: [translationSessions.providerId], references: [providers.id] }),
  batches: many(translationBatches),
}));