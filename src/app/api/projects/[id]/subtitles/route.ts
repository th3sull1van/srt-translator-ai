import { getDb } from "@/db";
import { subtitles } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(req:Request, { params }: { params: Promise<{id:string}> }){
  const body=await req.json();
  const { updates } = body as { updates: { id:string; translatedText:string }[] };
  if (!Array.isArray(updates)) return Response.json({ error:"updates obrigatório" }, { status:400 });
  const db=getDb();
  for (const u of updates) {
    await db.update(subtitles).set({ translatedText: u.translatedText, status:"EDITED", updatedAt: new Date().toISOString() }).where(eq(subtitles.id, u.id)).run();
  }
  return Response.json({ ok:true });
}
