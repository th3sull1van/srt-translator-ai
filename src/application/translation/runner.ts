import "server-only";
import { getDb } from "@/db";
import { translationSessions, translationBatches, subtitles, events } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getProviderRow } from "@/infrastructure/llm/factory";
import { OpenAICompatibleProvider } from "@/infrastructure/llm/openai-compatible";
import { validateTranslationResponse } from "@/infrastructure/llm/validator";
import { isRetryable, backoff, sleep } from "@/infrastructure/llm/retry";
import { buildContext } from "@/domain/translation/context-manager";
import { estimateTokens } from "@/lib/tokens/estimate";
import { buildSystemPrompt } from "@/infrastructure/llm/prompt";
import { rebuildWithTranslation, prepareForTranslation, restoreAfterTranslation } from "@/lib/srt/markup";

const running = new Set<string>();

export function isRunning(id:string){ return running.has(id); }

async function logEvent(sessionId:string, projectId:string, type:string, payload:any={}){
  const db=getDb();
  await db.insert(events).values({ id: nanoid(), sessionId, projectId, type, payload: JSON.stringify(payload), createdAt: new Date().toISOString() }).run();
}

export async function startSession(sessionId: string){
  if (running.has(sessionId)) return;
  running.add(sessionId);
  try { await runLoop(sessionId); } finally { running.delete(sessionId); }
}

async function runLoop(sessionId: string){
  const db = getDb();
  let [session] = await db.select().from(translationSessions).where(eq(translationSessions.id, sessionId)).all() as any[];
  if (!session) return;
  const projectId = session.projectId;

  // mark TRANSLATING if PENDING/PREPARING/PAUSED
  if (["PENDING","PAUSED","PREPARING"].includes(session.status)) {
    await db.update(translationSessions).set({ status: "TRANSLATING", startedAt: session.startedAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }).where(eq(translationSessions.id, sessionId)).run();
    await logEvent(sessionId, projectId, "SESSION_RESUMED", {});
  } else if (session.status!=="TRANSLATING") return;

  const providerRow = session.providerId ? await getProviderRow(session.providerId) : null;
  if (!providerRow) {
    await db.update(translationSessions).set({ status:"FAILED", updatedAt: new Date().toISOString() }).where(eq(translationSessions.id, sessionId)).run();
    await logEvent(sessionId, projectId, "SESSION_FAILED", { error: "Provider não encontrado" });
    return;
  }
  const provider = new OpenAICompatibleProvider(providerRow.baseUrl, providerRow.apiKey, session.model);
  const settings = session.settings ? JSON.parse(session.settings as any) : {};
  const profile = settings.profile ?? { style:"Equilibrado", formality:"Neutro", priority:"Equilíbrio", subtitleConcision:true };
  const glossary: {sourceTerm:string,targetTerm:string}[] = settings.glossary ?? [];
  const ctxCfg = { before: settings.contextBefore ?? 10, after: settings.contextAfter ?? 5 };

  // Load subtitles ordered
  const allSubs = await db.select().from(subtitles).where(eq(subtitles.projectId, projectId)).orderBy(asc(subtitles.sequence)).all() as any[];
  const batches = await db.select().from(translationBatches).where(eq(translationBatches.sessionId, sessionId)).orderBy(asc(translationBatches.batchNumber)).all() as any[];

  // Jobs that are still pending (sequential loop replaced by pool)
  const pending = batches.filter((b:any)=> b.status !== "COMPLETED");
  let cursor = 0;
  const getConcurrency=async()=>{
    const [s]=await db.select().from(translationSessions).where(eq(translationSessions.id, sessionId)).all() as any[];
    return Math.max(1, Math.min(16, s?.concurrency ?? 4));
  };
  let concurrency = await getConcurrency();

  async function runBatch(batch:any){
    const [fresh] = await db.select().from(translationSessions).where(eq(translationSessions.id, sessionId)).all() as any[];
    if (!fresh || ["PAUSED","CANCELLED","CANCELLING","COMPLETED","FAILED"].includes(fresh.status)) {
      if (fresh?.status==="CANCELLING") {
        await db.update(translationSessions).set({ status:"CANCELLED", updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, sessionId)).run();
        await logEvent(sessionId, projectId, "SESSION_CANCELLED", {});
      }
      return "break" as const;
    }
    // double-check batch wasn't completed by another worker
    const [cur]=await db.select().from(translationBatches).where(eq(translationBatches.id, batch.id)).all() as any[];
    if (cur?.status==="COMPLETED") return;

    await db.update(translationBatches).set({ status:"TRANSLATING", startedAt: new Date().toISOString(), attempts: batch.attempts+1 }).where(eq(translationBatches.id, batch.id)).run();
    await logEvent(sessionId, projectId, "BATCH_STARTED", { batchNumber: batch.batchNumber });

    const ids: string[] = JSON.parse(batch.subtitleIds);
    const batchEntries = allSubs.filter((s:any)=> ids.includes(s.id));
    // map to entry for context manager: need indices
    const startIdx = allSubs.findIndex((s:any)=> s.id===ids[0]);
    const endIdx = allSubs.findIndex((s:any)=> s.id===ids[ids.length-1]);
    const { before, after } = buildContext(allSubs as any, startIdx, endIdx, ctxCfg);

    // Placeholders como {an8} são substituídos por sentinelas para não quebrarem na tradução
    const prepared = new Map<string, ReturnType<typeof prepareForTranslation>>();
    for (const e of batchEntries) prepared.set(e.id, prepareForTranslation(e.rawText));
    const llmReq = {
      entries: batchEntries.map((e:any)=> ({ id:e.id, text: prepared.get(e.id)!.textForLLM })),
      sourceLang: session.sourceLang,
      targetLang: session.targetLang,
      contextBefore: before,
      contextAfter: after,
      glossary,
      profile,
    };

    const inputTokens = estimateTokens(buildSystemPrompt(session.targetLang, glossary, profile)) + estimateTokens(JSON.stringify(llmReq.entries)) + before.reduce((s:any,c:any)=>s+estimateTokens(c.original),0) + after.reduce((s:any,c:any)=>s+estimateTokens(c.original),0);
    const expectedOutput = batchEntries.reduce((s:any,e:any)=> s+ estimateTokens(e.rawText)*1.3, 0);
    let success=false; let lastError=""; let usage:any=null; let translations:any[]=[];
    let attempt=0; const maxAttempts=3; // 1 + 2 retries for network, plus 2 repairs
    let repairAttempts=0;
    while (attempt < maxAttempts) {
      try {
        const t0=Date.now();
        const res = await provider.translate(llmReq as any);
        const latency=Date.now()-t0;
        usage=res.usage;
        const validation = validateTranslationResponse({ translations: res.translations as any }, ids);
        if (!validation.ok) {
          if (repairAttempts < 2) {
            repairAttempts++;
            const missing = ids.filter(id=> !res.translations.some((t:any)=>t.id===id));
            // attempt repair by re-asking only missing
            if (missing.length>0 && missing.length < ids.length) {
              const repairReq = {
                ...llmReq,
                entries: batchEntries.filter((e:any)=> missing.includes(e.id)).map((e:any)=>({ id:e.id, text: prepared.get(e.id)?.textForLLM ?? e.rawText }))
              };
              const repairRes = await provider.translate(repairReq as any);
              const merged = [...res.translations, ...repairRes.translations];
              const v2 = validateTranslationResponse({ translations: merged as any }, ids);
              if (v2.ok) { translations=merged; success=true; break; }
              lastError = v2.errors.join("; ");
            } else {
              lastError = validation.errors.join("; ");
            }
            // retry whole batch
            attempt++; await sleep(backoff(attempt));
            continue;
          } else {
            lastError = validation.errors.join("; ");
            break;
          }
        }
        translations=res.translations;
        success=true;
        // record latency
        await db.update(translationBatches).set({ latency }).where(eq(translationBatches.id, batch.id)).run();
        break;
      } catch (e:any) {
        lastError = e?.message ?? String(e);
        const status = e?.status;
        if (status===401||status===403||status===400||status===404) { // permanent
          break;
        }
        if (!isRetryable(e)) { break; }
        attempt++;
        if (attempt>=maxAttempts) break;
        await sleep(backoff(attempt));
      }
    }

    if (success) {
      // update subtitles: rebuild markup preservation
      for (const t of translations) {
        const orig = batchEntries.find((e:any)=> e.id===t.id);
        if (!orig) continue;
        const restored = restoreAfterTranslation(t.text, prepared.get(t.id)?.placeholders ?? []);
        const finalText = rebuildWithTranslation(orig.rawText, restored);
        await db.update(subtitles).set({ translatedText: finalText, status:"TRANSLATED", updatedAt: new Date().toISOString() }).where(eq(subtitles.id, t.id)).run();
        
        // Sincroniza allSubs em memória para que os próximos lotes recebam contextBefore traduzido
        const memSub = allSubs.find((s:any)=> s.id === t.id);
        if (memSub) {
          memSub.translatedText = finalText;
          memSub.status = "TRANSLATED";
        }
      }
      await db.update(translationBatches).set({
        status:"COMPLETED",
        completedAt:new Date().toISOString(),
        inputTokens: usage?.prompt_tokens ?? inputTokens,
        outputTokens: usage?.completion_tokens ?? expectedOutput,
        error: null
      }).where(eq(translationBatches.id, batch.id)).run();

      // update session progress & cumulative token usage directly from completed batches (concurrency safe)
      const allBatches = await db.select().from(translationBatches).where(eq(translationBatches.sessionId, sessionId)).all() as any[];
      const completedBatches = allBatches.filter((b:any)=> b.status==="COMPLETED");
      const completed = completedBatches.length;
      const total = batches.length;
      const totalInput = completedBatches.reduce((sum: number, b: any)=> sum + (b.inputTokens ?? 0), 0);
      const totalOutput = completedBatches.reduce((sum: number, b: any)=> sum + (b.outputTokens ?? 0), 0);
      const tokenUsage = { input: totalInput, output: totalOutput };
      await db.update(translationSessions).set({
        progress: JSON.stringify({ completed, total }),
        tokenUsage: JSON.stringify(tokenUsage),
        updatedAt: new Date().toISOString()
      }).where(eq(translationSessions.id, sessionId)).run();
      await logEvent(sessionId, projectId, "BATCH_COMPLETED", { batchNumber: batch.batchNumber });
    } else {
      await db.update(translationBatches).set({ status:"FAILED", error: lastError.slice(0,2000), completedAt: new Date().toISOString() }).where(eq(translationBatches.id, batch.id)).run();
      await logEvent(sessionId, projectId, "BATCH_FAILED", { batchNumber: batch.batchNumber, error:lastError });
    }
  }

  // Concurrency pool: respects live concurrency value (hot-update via PATCH updateConfig)
  const workers: Promise<void>[] = [];
  let shouldBreak = false;
  // Refresh concurrency every batch
  const refreshConcurrency = async()=> { concurrency = await getConcurrency(); };
  async function worker(){
    while (!shouldBreak) {
      await refreshConcurrency();
      const b = pending[cursor++];
      if (!b) break;
      const r = await runBatch(b);
      if (r === "break") { shouldBreak = true; break; }
    }
  }
  for (let i=0;i<concurrency;i++) workers.push(worker());
  await Promise.all(workers);
  if (shouldBreak) return;

  // final status
  const finalBatches = await db.select().from(translationBatches).where(eq(translationBatches.sessionId, sessionId)).all() as any[];
  const [finalSession] = await db.select().from(translationSessions).where(eq(translationSessions.id, sessionId)).all() as any[];
  if (finalSession.status==="TRANSLATING") {
    const anyFailed = finalBatches.some((b:any)=>b.status==="FAILED");
    const allDone = finalBatches.every((b:any)=>b.status==="COMPLETED");
    if (allDone) {
      await db.update(translationSessions).set({ status:"COMPLETED", completedAt:new Date().toISOString(), updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, sessionId)).run();
      await logEvent(sessionId, projectId, "SESSION_COMPLETED", {});
    } else if (anyFailed) {
      await db.update(translationSessions).set({ status:"NEEDS_REVIEW", updatedAt:new Date().toISOString() }).where(eq(translationSessions.id, sessionId)).run();
      await logEvent(sessionId, projectId, "SESSION_NEEDS_REVIEW", {});
    }
  }
}