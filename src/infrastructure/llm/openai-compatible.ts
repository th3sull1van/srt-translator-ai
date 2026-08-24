import type { LLMProvider, TranslationRequest, TranslationResponse, ModelInfo, ConnectionResult } from "./types";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";

export class OpenAICompatibleProvider implements LLMProvider {
  constructor(private baseUrl: string, private apiKey: string, private model: string) {}

  private get base() { return this.baseUrl.replace(/\/+$/,""); }

  async testConnection(): Promise<ConnectionResult> {
    const t0 = Date.now();
    try {
      if (!this.baseUrl || !this.apiKey) return { ok:false, message: "Missing base URL or API Key." };
      const res = await fetch(`${this.base}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
        signal: AbortSignal.timeout(8000),
      });
      const latencyMs = Date.now()-t0;
      if (res.status===401||res.status===403) return { ok:false, message: "Invalid API Key or no permission.", latencyMs };
      if (!res.ok) {
        const txt = await res.text().catch(()=> "");
        return { ok:false, message: `Endpoint respondeu ${res.status}: ${txt.slice(0,200)}`, latencyMs };
      }
      return { ok:true, message: "Connection OK.", latencyMs };
    } catch (e:any) {
      return { ok:false, message: e?.message?.includes("timeout") ? "Connection timed out." : `Connection failed: ${e?.message}` };
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    const res = await fetch(`${this.base}/models`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Falha ao listar modelos: ${res.status}`);
    const data = await res.json() as any;
    const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
    return list.map((m:any)=> typeof m==="string" ? { id: m } : { id: m.id, object: m.object, created: m.created, owned_by: m.owned_by });
  }

  async translate(req: TranslationRequest): Promise<TranslationResponse> {
    const system = buildSystemPrompt(req.targetLang, req.glossary, req.profile);
    const user = buildUserPrompt(req);
    const body = {
      model: this.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    };
    const res = await fetch(`${this.base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(()=> "");
      throw Object.assign(new Error(`LLM ${res.status}: ${txt.slice(0,400)}`), { status: res.status });
    }
    const data = await res.json() as any;
    const content: string = data.choices?.[0]?.message?.content ?? "";
    let parsed: any;
    try { parsed = JSON.parse(content); } catch {
      // try to extract JSON block
      const m = content.match(/\{[\s\S]*\}/);
      if (m) try { parsed = JSON.parse(m[0]); } catch {}
      if (!parsed) throw new Error("Response is not valid JSON: " + content.slice(0,500));
    }
    const translations = Array.isArray(parsed.translations) ? parsed.translations : Array.isArray(parsed) ? parsed : [];
    const usage = data.usage ? { prompt_tokens: data.usage.prompt_tokens, completion_tokens: data.usage.completion_tokens, total_tokens: data.usage.total_tokens } : undefined;
    return { translations: translations.map((t:any)=>({ id: String(t.id), text: String(t.text ?? "") })), usage, raw: content };
  }
}
