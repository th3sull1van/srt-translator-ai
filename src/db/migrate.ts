import { getDb } from "./index";
// Tables are auto-created via CREATE TABLE IF NOT EXISTS in getDb()
// This file is a placeholder for explicit migrations if needed.
getDb();
console.log("DB initialized (tables ensured).");
