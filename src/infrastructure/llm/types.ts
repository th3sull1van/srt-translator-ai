export interface ModelInfo { id: string; object?: string; created?: number; owned_by?: string; }
export interface ConnectionResult { ok: boolean; message: string; latencyMs?: number; }
export interface TranslationRequest {
  entries: { id: string; text: string }[];
  sourceLang: string;
  targetLang: string;
  contextBefore: { id: string; original: string; translation?: string }[];
  contextAfter: { id: string; original: string }[];
  glossary: { sourceTerm: string; targetTerm: string }[];
  profile: { style: string; formality: string; priority: string; subtitleConcision: boolean; literalness?: string; naturalness?: string; };
}
export interface TranslationResponse { translations: { id: string; text: string }[]; usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number; cached_tokens?: number; }; raw?: string; }
export interface LLMProvider {
  testConnection(): Promise<ConnectionResult>;
  listModels(): Promise<ModelInfo[]>;
  translate(req: TranslationRequest): Promise<TranslationResponse>;
}
