import { getDb } from "@/db";
import { providers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { OpenAICompatibleProvider } from "@/infrastructure/llm/openai-compatible";

export async function GET(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const db=getDb();
  const [row]=await db.select().from(providers).where(eq(providers.id, id)).all() as any[];
  if(!row) return Response.json({ error:"Provider não encontrado" }, { status:404 });
  const p=new OpenAICompatibleProvider(row.baseUrl, row.apiKey, row.defaultModel);
  try {
    const models=await p.listModels();
    return Response.json(models);
  } catch(e:any){ return Response.json({ error:e.message }, { status:500 }); }
}
