import { getDb } from "@/db";
import { projects, subtitles, translationSessions, providers } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

export async function GET(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  const [project]=await db.select().from(projects).where(eq(projects.id, id)).all() as any[];
  if (!project) return Response.json({ error:"Não encontrado" }, { status:404 });
  const subs=await db.select().from(subtitles).where(eq(subtitles.projectId, id)).orderBy(asc(subtitles.sequence)).all();
  const sessions=await db.select().from(translationSessions).where(eq(translationSessions.projectId, id)).orderBy(asc(translationSessions.createdAt)).all();
  // Attach provider names for display (avoid exposing apiKey)
  const providerRows = await db.select({ id: providers.id, name: providers.name }).from(providers).all() as any[];
  const providerMap = new Map(providerRows.map((p:any)=>[p.id, p.name]));
  const sessionsWithProvider = (sessions as any[]).map(s=> ({ ...s, providerName: s.providerId ? (providerMap.get(s.providerId) ?? null) : null }));
  return Response.json({ project, subtitles: subs, sessions: sessionsWithProvider });
}
export async function DELETE(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  await db.delete(projects).where(eq(projects.id, id)).run();
  return Response.json({ ok:true });
}
export async function PATCH(req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const body=await req.json();
  const db=getDb();
  const patch:any={ updatedAt: new Date().toISOString() };
  if (body.name) patch.name=body.name;
  if (body.targetLang) patch.targetLang=body.targetLang;
  if (body.sourceLang) patch.sourceLang=body.sourceLang;
  if (body.settings !== undefined) patch.settings = body.settings ? JSON.stringify(body.settings) : null;
  await db.update(projects).set(patch).where(eq(projects.id, id)).run();
  return Response.json({ ok:true });
}
