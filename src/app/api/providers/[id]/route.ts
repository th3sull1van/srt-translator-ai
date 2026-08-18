import { getDb } from "@/db";
import { providers } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PUT(req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const body=await req.json();
  const db=getDb();
  const patch:any={ updatedAt: new Date().toISOString() };
  if (body.name) patch.name=body.name;
  if (body.baseUrl) patch.baseUrl=body.baseUrl;
  if (body.apiKey && !body.apiKey.includes("•") && body.apiKey.trim() !== "") patch.apiKey=body.apiKey.trim();
  if (body.defaultModel) patch.defaultModel=body.defaultModel;
  if (body.enabled!==undefined) patch.enabled=body.enabled?1:0;
  await db.update(providers).set(patch).where(eq(providers.id, id)).run();
  return Response.json({ ok:true });
}
export async function DELETE(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  await db.delete(providers).where(eq(providers.id, id)).run();
  return Response.json({ ok:true });
}
export async function GET(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  const [row]=await db.select().from(providers).where(eq(providers.id, id)).all() as any[];
  if (!row) return Response.json({ error:"Não encontrado" }, { status:404 });
  const masked={ ...row, apiKey: row.apiKey ? `sk-${"•".repeat(16)}${row.apiKey.slice(-4)}`:"" };
  return Response.json(masked);
}
