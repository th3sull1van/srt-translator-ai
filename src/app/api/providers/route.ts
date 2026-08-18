import { getDb } from "@/db";
import { providers } from "@/db/schema";
import { nanoid } from "nanoid";

export async function GET(){
  const db=getDb();
  const rows = await db.select().from(providers).all();
  const masked = rows.map((r:any)=> ({ ...r, apiKey: r.apiKey ? `sk-${"•".repeat(16)}${r.apiKey.slice(-4)}` : "" }));
  return Response.json(masked);
}
export async function POST(req:Request){
  const body=await req.json();
  const { name, baseUrl, apiKey, defaultModel } = body;
  if (!name || !baseUrl || !apiKey || !defaultModel) return Response.json({ error:"Campos obrigatórios" }, { status:400 });
  const db=getDb();
  const id=nanoid(10);
  const now=new Date().toISOString();
  await db.insert(providers).values({ id, name, baseUrl, apiKey, defaultModel, enabled:1, createdAt:now, updatedAt:now }).run();
  return Response.json({ id });
}
