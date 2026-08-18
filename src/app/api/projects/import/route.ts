import { getDb } from "@/db";
import { projects, subtitles } from "@/db/schema";
import { parseSrt } from "@/lib/srt/parser";
import { nanoid } from "nanoid";

export async function POST(req:Request){
  const body=await req.json();
  const { name, filename, content, sourceLang="auto", targetLang, settings } = body;
  if (!content || !targetLang) return Response.json({ error:"Conteúdo e idioma de destino obrigatórios" }, { status:400 });
  const parsed=parseSrt(content);
  if (parsed.hasFatal) return Response.json({ error:"Erro fatal no SRT", issues: parsed.issues }, { status:400 });
  const db=getDb();
  const projectId=nanoid(10);
  const now=new Date().toISOString();
  const duration = parsed.entries.length ? parsed.entries[parsed.entries.length-1].endTime - parsed.entries[0].startTime : 0;
  await db.insert(projects).values({
    id: projectId, name: name || filename?.replace(/\.srt$/i,"") || "Projeto",
    sourceFilename: filename || "unknown.srt",
    sourceLang, targetLang,
    subtitleCount: parsed.entries.length,
    duration,
    status: "PENDING",
    settings: settings ? JSON.stringify(settings) : null,
    createdAt: now, updatedAt: now,
  }).run();

  const chunkSize = 200;
  for (let i = 0; i < parsed.entries.length; i += chunkSize) {
    const chunk = parsed.entries.slice(i, i + chunkSize);
    await db.insert(subtitles).values(chunk.map(e => ({
      id: e.id,
      projectId,
      sequence: e.sequence,
      startTime: e.startTime,
      endTime: e.endTime,
      rawText: e.rawText,
      translatedText: null,
      status: "PENDING",
      metadata: JSON.stringify(e.metadata),
      createdAt: now,
      updatedAt: now,
    }))).run();
  }
  return Response.json({ projectId, count: parsed.entries.length, issues: parsed.issues });
}
