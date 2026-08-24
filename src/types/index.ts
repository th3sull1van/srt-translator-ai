export type SubtitleStatus = "PENDING" | "TRANSLATING" | "TRANSLATED" | "REVIEWED" | "EDITED" | "FAILED";
export type SessionStatus = "PENDING" | "PREPARING" | "TRANSLATING" | "PAUSED" | "CANCELLING" | "CANCELLED" | "COMPLETED" | "FAILED" | "NEEDS_REVIEW";
export type BatchStatus = "PENDING" | "TRANSLATING" | "COMPLETED" | "FAILED" | "RETRYING";
export type ParseSeverity = "fatal" | "recoverable" | "warning";

export interface SubtitleMetadata {
  charCount: number;
  lineCount: number;
  charsPerSecond: number;
  hasTags: boolean;
  hasMusic: boolean;
  hasSDH: boolean;
}

export interface SubtitleEntry {
  id: string;
  sequence: number;
  startTime: number;
  endTime: number;
  rawText: string;
  translatedText: string | null;
  status: SubtitleStatus;
  metadata: SubtitleMetadata;
}

export interface ParseIssue {
  severity: ParseSeverity;
  sequence?: number;
  message: string;
  code?: string;
  line?: number;
  // Optional interpolation vars for i18n rendering of `code`
  [key: string]: string | number | undefined;
}

export interface ParseResult {
  entries: SubtitleEntry[];
  issues: ParseIssue[];
  hasFatal: boolean;
}

export interface ProviderConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  enabled: number;
  createdAt: string;
  updatedAt: string;
}

export interface ModelInfo { id: string; object?: string; created?: number; owned_by?: string; }

export interface TranslationRequest {
  batchId: string;
  entries: { id: string; text: string }[];
  sourceLang: string;
  targetLang: string;
  contextBefore: { id: string; original: string; translation?: string }[];
  contextAfter: { id: string; original: string }[];
  glossary: { sourceTerm: string; targetTerm: string }[];
  profile: TranslationProfile;
}

export interface TranslationResponse { translations: { id: string; text: string }[]; usage?: TokenUsage; raw?: string; }

export interface TranslationProfile {
  style: string;
  formality: string;
  literalness: string;
  naturalness: string;
  subtitleConcision: boolean;
  priority: "Fidelidade" | "Naturalidade" | "Equilíbrio";
}

export interface TokenUsage { inputTokens?: number; outputTokens?: number; totalTokens?: number; cachedTokens?: number; reasoningTokens?: number; }
export interface CostEstimate { inputTokens: number; outputTokens: number; totalTokens: number; inputCost: number; outputCost: number; totalCost: number; }

export interface BatchConfig {
  targetTokens: number;
  minSubtitles: number;
  maxSubtitles: number;
  contextBefore: number;
  contextAfter: number;
  maxContextTokens: number;
}
