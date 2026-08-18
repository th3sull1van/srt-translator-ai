import { getDb } from "@/db";
import { projects, subtitles } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { serializeSrt, buildExportFilename } from "@/lib/srt/serializer";

export async function GET(req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const url=new URL(req.url);
  const bom=url.searchParams.get("bom")==="1";
  const db=getDb();
  const [project]=await db.select().from(projects).where(eq(projects.id, id)).all() as any[];
  if (!project) return Response.json({ error:"Não encontrado" }, { status:404 });
  const subs=await db.select().from(subtitles).where(eq(subtitles.projectId, id)).orderBy(asc(subtitles.sequence)).all() as any[];
  const entries=subs.map((s:any)=> ({ id:s.id, sequence:s.sequence, startTime:s.startTime, endTime:s.endTime, rawText:s.rawText, translatedText:s.translatedText, status:s.status, metadata: JSON.parse(s.metadata||"{}") }));
  const srt=serializeSrt(entries as any, { useTranslated:true });
  const filename=buildExportFilename(project.sourceFilename, project.targetLang, project.sourceLang);
  const body = bom ? "\uFEFF"+srt : srt;
  return new Response(body, { headers: { "Content-Type":"application/srt; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` } });
}
