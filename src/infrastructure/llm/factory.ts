import "server-only";
import { getDb } from "@/db";
import { providers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { OpenAICompatibleProvider } from "./openai-compatible";
export async function getProviderInstance(providerId: string) {
  const db = getDb();
  const [row] = await db.select().from(providers).where(eq(providers.id, providerId)).all();
  if (!row) throw new Error("Provider não encontrado");
  return new OpenAICompatibleProvider(row.baseUrl, row.apiKey, row.defaultModel);
}
export async function getProviderRow(providerId: string) {
  const db = getDb();
  const [row] = await db.select().from(providers).where(eq(providers.id, providerId)).all();
  return row ?? null;
}
