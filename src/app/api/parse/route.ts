import { parseSrt } from "@/lib/srt/parser";
export async function POST(req:Request){
  const body=await req.json();
  const { content } = body;
  if (!content) return Response.json({ error:"content obrigatório" }, { status:400 });
  const result=parseSrt(content);
  return Response.json(result);
}
