import { getDb } from "@/db";
import { translationSessions, translationBatches } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(_req:Request, { params }: { params: Promise<{id:string}> }){
  const { id } = await params;
  const encoder=new TextEncoder();
  let closed=false;
  let interval: NodeJS.Timeout | null = null;
  const stream=new ReadableStream({
    async start(controller){
      const send=(data:any)=> {
        if (closed) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch {}
      };
      let lastStatus="";
      let lastElapsedMs: number | null = null;
      const TERMINAL = ["COMPLETED","CANCELLED","FAILED","NEEDS_REVIEW"];
      interval=setInterval(async ()=>{
        try {
          const db=getDb();
          const [session]=await db.select().from(translationSessions).where(eq(translationSessions.id, id)).all() as any[];
          if (!session) { send({ type:"error", message:"Sessão não encontrada" }); if (interval) clearInterval(interval); controller.close(); return; }
          const batches=await db.select().from(translationBatches).where(eq(translationBatches.sessionId, id)).all() as any[];
          const completed=batches.filter((b:any)=>b.status==="COMPLETED").length;
          const failed=batches.filter((b:any)=>b.status==="FAILED").length;
          const translating=batches.filter((b:any)=>b.status==="TRANSLATING").length;
          const pending=batches.filter((b:any)=>b.status==="PENDING").length;
          const total=batches.length;
          const tokenUsage = session.tokenUsage ? JSON.parse(session.tokenUsage as any) : null;
          const totalTokens = tokenUsage ? (tokenUsage.input ?? 0) + (tokenUsage.output ?? 0) : 0;
          const elapsedMs =
            session.completedAt
              ? new Date(session.completedAt as string).getTime() -
                new Date(session.startedAt as string).getTime()
              : session.startedAt
                ? Date.now() - new Date(session.startedAt as string).getTime()
                : null;
          // If terminal, freeze elapsed at the value captured on transition and close stream
          if (TERMINAL.includes(session.status)) {
            if (lastElapsedMs == null && elapsedMs != null) lastElapsedMs = elapsedMs;
          }
          const outElapsed = TERMINAL.includes(session.status) && lastElapsedMs != null ? lastElapsedMs : elapsedMs;
          // Avg batch latency from completed batches
          const latencies = batches.filter((b:any)=> b.latency != null).map((b:any)=> b.latency as number);
          const avgLatencyMs = latencies.length ? Math.round(latencies.reduce((a:number,b:number)=>a+b,0)/latencies.length) : null;
          // Batch ETA
          const currentBatch = batches.find((b:any)=> b.status==="TRANSLATING") ?? null;
          let batchElapsedMs: number | null = null;
          if (currentBatch?.startedAt) batchElapsedMs = Date.now() - new Date(currentBatch.startedAt as string).getTime();
          let etaBatchMs: number | null = null;
          if (avgLatencyMs != null && batchElapsedMs != null) etaBatchMs = Math.max(0, avgLatencyMs - batchElapsedMs);
          else if (avgLatencyMs != null && translating) etaBatchMs = avgLatencyMs;

          // Total ETA
          let etaTotalMs: number | null = null;
          const remaining = total - completed;
          if (remaining > 0) {
            const active = Math.max(1, session.concurrency ?? 1);
            if (avgLatencyMs != null) {
              // ETA = remaining * avgLatency / concurrency, minus current batch progress
              const raw = (remaining * avgLatencyMs) / active;
              etaTotalMs = etaBatchMs != null ? raw - (avgLatencyMs - etaBatchMs) + etaBatchMs : raw;
              etaTotalMs = Math.max(0, Math.round(etaTotalMs));
            } else if (elapsedMs != null && completed > 0) {
              const perBatch = elapsedMs / completed;
              etaTotalMs = Math.round(perBatch * remaining / Math.max(1, session.concurrency ?? 1));
            }
          } else if (total && completed === total) etaTotalMs = 0;

          const tokensPerSecond = elapsedMs && elapsedMs > 2000 && totalTokens ? Math.round((totalTokens / elapsedMs) * 1000) : null;

          const payload={
            type:"progress",
            status:session.status,
            completed, failed, total, translating, pending,
            progress: session.progress ? JSON.parse(session.progress as any):null,
            tokenUsage,
            totalTokens,
            elapsedMs: outElapsed,
            tokensPerSecond,
            avgLatencyMs,
            batchElapsedMs,
            etaBatchMs,
            etaTotalMs,
            currentBatch: currentBatch ? { batchNumber: currentBatch.batchNumber, startedAt: currentBatch.startedAt, attempts: currentBatch.attempts } : null,
            estimatedCost: session.estimatedCost
          };
          send(payload);
          lastStatus=session.status;
          if (TERMINAL.includes(session.status)) {
            setTimeout(()=> { if (interval) clearInterval(interval); if(!closed) try{controller.close();}catch{} }, 5000);
          }
        } catch(e:any){ send({ type:"error", message:e.message }); }
      }, 800);
      send({ type:"hello", sessionId:id });
      const origClose=controller.close.bind(controller);
      // @ts-ignore
      controller.close=()=>{ closed=true; if (interval) clearInterval(interval); return origClose(); };
    },
    cancel(){ closed=true; if (interval) clearInterval(interval); }
  });
  return new Response(stream, { headers: { "Content-Type":"text/event-stream", "Cache-Control":"no-cache, no-transform", Connection:"keep-alive" } });
}
