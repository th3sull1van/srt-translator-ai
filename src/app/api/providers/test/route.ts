import { OpenAICompatibleProvider } from "@/infrastructure/llm/openai-compatible";
export async function POST(req:Request){
  const { baseUrl, apiKey, model } = await req.json();
  if (!baseUrl || !apiKey) return Response.json({ ok:false, message:"Base URL e API Key são obrigatórios" });
  const p=new OpenAICompatibleProvider(baseUrl, apiKey, model ?? "gpt-4o-mini");
  const r=await p.testConnection();
  return Response.json(r);
}
