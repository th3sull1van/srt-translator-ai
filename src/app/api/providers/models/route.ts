import { OpenAICompatibleProvider } from "@/infrastructure/llm/openai-compatible";
export async function POST(req:Request){
  const { baseUrl, apiKey } = await req.json();
  if (!baseUrl || !apiKey) return Response.json({ error:"Faltam credenciais" }, { status:400 });
  const p=new OpenAICompatibleProvider(baseUrl, apiKey, "test");
  try {
    const models=await p.listModels();
    return Response.json(models);
  } catch(e:any){ return Response.json({ error:e.message }, { status:500 }); }
}
