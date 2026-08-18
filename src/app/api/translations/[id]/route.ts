import { getDb } from "@/db";
import { translationSessions, translationBatches, subtitles } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { startSession, isRunning } from "@/application/translation/runner";

export async function GET(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  const [session]=await db.select().from(translationSessions).where(eq(translationSessions.id, id)).all() as any[];
  if (!session) return Response.json({ error:"Não encontrado" }, { status:404 });
  const batches=await db.select().from(translationBatches).where(eq(translationBatches.sessionId, id)).orderBy(asc(translationBatches.batchNumber)).all();
  const subs=await db.select().from(subtitles).where(eq(subtitles.projectId, session.projectId)).orderBy(asc(subtitles.sequence)).all();
  return Response.json({ session, batches, subtitles: subs, running: isRunning(id) });
}

export async function DELETE(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  const [session]=await db.select().from(translationSessions).where(eq(translationSessions.id, id)).all() as any[];
  if (!session) return Response.json({ error:"Não encontrado" }, { status:404 });
  if (isRunning(id)) return Response.json({ error:"Sessão em execução — pause ou cancele antes de excluir." }, { status:409 });
  await db.delete(translationBatches).where(eq(translationBatches.sessionId, id)).run();
  await db.delete(translationSessions).where(eq(translationSessions.id, id)).run();
  return Response.json({ ok:true });
}

export async function PATCH(req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const body=await req.json();
  const { action } = body as { action: "pause"|"resume"|"cancel"|"retry"|"rename"|"updateConfig"; name?: string };
  const db=getDb();
  const [session]=await db.select().from(translationSessions).where(eq(translationSessions.id, id)).all() as any[];
  if (!session) return Response.json({ error:"Não encontrado" }, { status:404 });

  if (action==="updateConfig") {
    const allowed = ["COMPLETED","CANCELLED"].includes(session.status);
    if (isRunning(id)) return Response.json({ error:"Sessão em execução — pause antes de editar." }, { status:409 });
    if (allowed) return Response.json({ error:"Sessão finalizada não pode ser editada." }, { status:400 });
    const patch:any={ updatedAt: new Date().toISOString() };
    if (body.providerId) patch.providerId = body.providerId;
    if (body.model) patch.model = body.model;
    if (body.concurrency != null) patch.concurrency = Number(body.concurrency);
    // Merge settings
    const prev = session.settings ? JSON.parse(session.settings as any) : {};
    const nextSettings = { ...prev };
    if (body.profile) nextSettings.profile = body.profile;
    if (body.glossary) nextSettings.glossary = body.glossary;
    if (body.batchConfig) { nextSettings.batchConfig = body.batchConfig; nextSettings.contextBefore = body.batchConfig.contextBefore ?? nextSettings.contextBefore; nextSettings.contextAfter = body.batchConfig.contextAfter ?? nextSettings.contextAfter; }
    patch.settings = JSON.stringify(nextSettings);
    if (body.sourceLang) patch.sourceLang = body.sourceLang;
    if (body.targetLang) patch.targetLang = body.targetLang;
    await db.update(translationSessions).set(patch).where(eq(translationSessions.id, id)).run();
    return Response.json({ ok:true });
  }

  if (action==="rename") {
    if (!body.name?.trim()) return Response.json({ error:"Nome obrigatório" }, { status:400 });
    await db.update(translationSessions).set({ name: body.name.trim(), updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, id)).run();
    return Response.json({ ok:true, name: body.name.trim() });
  }
  if (action==="pause") {
    await db.update(translationSessions).set({ status:"PAUSED", updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, id)).run();
    return Response.json({ ok:true, status:"PAUSED" });
  }
  if (action==="cancel") {
    const newStatus = session.status==="TRANSLATING" ? "CANCELLING" : "CANCELLED";
    await db.update(translationSessions).set({ status:newStatus, updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, id)).run();
    return Response.json({ ok:true, status:newStatus });
  }
  if (action==="resume") {
    await db.update(translationSessions).set({ status:"PENDING", updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, id)).run();
    setTimeout(()=> startSession(id).catch(console.error), 100);
    return Response.json({ ok:true, status:"PENDING" });
  }
  if (action==="retry") {
    const batches=await db.select().from(translationBatches).where(eq(translationBatches.sessionId, id)).all() as any[];
    for (const b of batches) if (b.status==="FAILED") await db.update(translationBatches).set({ status:"PENDING", error:null }).where(eq(translationBatches.id, b.id)).run();
    await db.update(translationSessions).set({ status:"PENDING", updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, id)).run();
    setTimeout(()=> startSession(id).catch(console.error), 100);
    return Response.json({ ok:true });
  }
  return Response.json({ error:"Ação inválida" }, { status:400 });
}
