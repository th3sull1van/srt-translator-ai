import { getDb } from "@/db";
import { projects, translationSessions, translationBatches, subtitles } from "@/db/schema";
import { nanoid } from "nanoid";
import { eq, asc } from "drizzle-orm";
import { planBatches } from "@/domain/translation/batch-manager";
import { estimateTokens } from "@/lib/tokens/estimate";
import { startSession } from "@/application/translation/runner";

export async function POST(req:Request){
  const body=await req.json();
  const { projectId, providerId, model, sourceLang, targetLang, profile, glossary, batchConfig, concurrency, name } = body;
  if (!projectId || !providerId || !model || !targetLang) return Response.json({ error:"Campos obrigatórios" }, { status:400 });
  const db=getDb();
  const subs=await db.select().from(subtitles).where(eq(subtitles.projectId, projectId)).orderBy(asc(subtitles.sequence)).all() as any[];
  if (!subs.length) return Response.json({ error:"Projeto sem legendas" }, { status:400 });
  const plan=planBatches(subs.map((s:any)=>({ id:s.id, rawText:s.rawText })), batchConfig ? { targetTokens: batchConfig.targetTokens ?? 1800, minSubtitles: batchConfig.minSubtitles ?? 6, maxSubtitles: batchConfig.maxSubtitles ?? 24 } : undefined);
  try {
    const [existing]=await db.select().from(projects).where(eq(projects.id, projectId)).all() as any[];
    const prev = existing?.settings ? JSON.parse(existing.settings) : {};
    const next = { ...prev, providerId, model, profile, glossary, batchConfig, concurrency };
    Object.keys(next).forEach(k => (next as any)[k] === undefined && delete (next as any)[k]);
    await db.update(projects).set({ settings: JSON.stringify(next), updatedAt: new Date().toISOString() }).where(eq(projects.id, projectId)).run();
  } catch {}
  // Auto name: Session #N
  const existingSessions = await db.select().from(translationSessions).where(eq(translationSessions.projectId, projectId)).all() as any[];
  const sessionName = name?.trim() || `Sessão #${existingSessions.length + 1}`;
  const sessionId=nanoid(10);
  const now=new Date().toISOString();
  const estInput = subs.reduce((s:any,e:any)=> s+ estimateTokens(e.rawText), 0);
  await db.insert(translationSessions).values({
    id: sessionId, name: sessionName, projectId, providerId, model, sourceLang: sourceLang ?? "auto", targetLang,
    status:"PENDING",
    progress: JSON.stringify({ completed:0, total: plan.batches.length }),
    tokenUsage: JSON.stringify({ input:0, output:0 }),
    estimatedCost:0,
    costLimit: null,
    settings: JSON.stringify({ profile: profile ?? { style:"Equilibrado", formality:"Neutro", priority:"Equilíbrio", subtitleConcision:true }, glossary: glossary ?? [], contextBefore: batchConfig?.contextBefore ?? 10, contextAfter: batchConfig?.contextAfter ?? 5, batchConfig }),
    promptVersion:"v1",
    concurrency: concurrency ?? 4,
    createdAt: now, updatedAt: now,
  }).run();
  for (let i=0;i<plan.batches.length;i++){
    const b=plan.batches[i];
    const batchSubs = subs.slice(b.startIdx, b.endIdx+1);
    await db.insert(translationBatches).values({
      id: nanoid(10), sessionId, batchNumber:i+1,
      startSequence: batchSubs[0].sequence, endSequence: batchSubs[batchSubs.length-1].sequence,
      subtitleIds: JSON.stringify(b.ids), status:"PENDING", attempts:0,
    }).run();
  }
  setTimeout(()=> startSession(sessionId).catch(e=> console.error(e)), 100);
  return Response.json({ sessionId, sessionName, batches: plan.batches.length, estimatedInputTokens: estInput });
}
export async function GET(req:Request){
  const url=new URL(req.url);
  const projectId=url.searchParams.get("projectId");
  const db=getDb();
  if (projectId) {
    const rows=await db.select().from(translationSessions).where(eq(translationSessions.projectId, projectId)).orderBy(asc(translationSessions.createdAt)).all();
    return Response.json(rows);
  }
  const rows=await db.select().from(translationSessions).orderBy(asc(translationSessions.createdAt)).all();
  return Response.json(rows);
}
