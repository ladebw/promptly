/**
 * Wire types for the Promptly intelligence layer.
 *
 * These describe what crosses the network between the browser and
 * `/api/questions` / `/api/generate`, and what the model provider must be able
 * to produce. They deliberately contain no provider-specific detail so the
 * implementation behind them can be swapped (OpenAI-compatible today, anything
 * else later) without touching callers.
 */

/** Question types the UI can render. Kept intentionally small for V1. */
export const QUESTION_TYPES = [
  "text",
  "textarea",
  "single_select",
  "multi_select",
  "boolean",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const SELECT_QUESTION_TYPES: QuestionType[] = [
  "single_select",
  "multi_select",
];

export function isQuestionType(value: unknown): value is QuestionType {
  return (
    typeof value === "string" &&
    (QUESTION_TYPES as readonly string[]).includes(value)
  );
}

export interface QuestionOption {
  value: string;
  label: string;
}

export interface AiQuestion {
  id: string;
  type: QuestionType;
  label: string;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  /** Required for `single_select` and `multi_select`. */
  options?: QuestionOption[];
  maxLength?: number;
}

/**
 * Optional pre-fill for the style & format step, derived from what the request
 * already told us. Values must match the app's own option lists.
 */
export interface StyleDefaults {
  style?: string;
  platform?: string;
  aspectRatio?: string;
  tone?: string;
  language?: string;
}

/** Token accounting reported by the provider. */
export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
  /** Input tokens served from the provider's prompt cache. */
  cachedInputTokens: number;
  /** Output tokens spent on hidden reasoning, when the model reports them. */
  reasoningTokens: number;
  totalTokens: number;
}

/** Per-call telemetry. Never rendered in the UI; used by the live evaluation. */
export interface AiMetrics {
  provider: string;
  model: string;
  latencyMs: number;
  usage: AiUsage | null;
  estimatedCostUsd: number | null;
  /** True when a single retry was needed before the output was usable. */
  retried: boolean;
  /** Why the local fallback was used, when it was. */
  errorCode?: string;
}

/** The response of `POST /api/questions`. */
export interface QuestionPlan {
  /**
   * Common values include general_chat, writing, marketing, image_generation,
   * video_generation, coding, research, business, education, seo, email,
   * presentation and data_analysis — but the type stays open on purpose so a
   * new intent never requires a code change.
   */
  intent: string;
  summary: string;
  known: Record<string, string>;
  questions: AiQuestion[];
  styleDefaults?: StyleDefaults;
  /** Where this plan came from. Never presented as an error to the user. */
  source: PlanSource;
  metrics?: AiMetrics;
}

export type PlanSource = "ai" | "fallback";

/** The response of `POST /api/generate`. */
export interface GenerateResponse {
  prompt: string;
  intent: string;
  modelHint: string | null;
  source: PlanSource;
  metrics?: AiMetrics;
}

/* -------------------------------------------------------------------------- */
/* Provider contract                                                          */
/* -------------------------------------------------------------------------- */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StructuredRequest {
  /** Trusted, developer-authored instructions. Never contains user text. */
  system: string;
  /** Untrusted user content, passed as its own message. */
  user: string;
  /** Rough output ceiling so a runaway answer cannot burn budget. */
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Receives token accounting when the provider reports it. */
  onUsage?: (usage: AiUsage) => void;
}

export type TextRequest = StructuredRequest;

/**
 * Everything the rest of the app is allowed to know about a model vendor.
 * `generateStructured` takes the parser so validation stays provider-agnostic.
 */
export interface AiProvider {
  /** Vendor label used in logs, e.g. "openai-compatible". */
  readonly name: string;
  /** Configured model name, or "" when unset. */
  readonly model: string;
  /** False when the environment is missing credentials or a model name. */
  isConfigured(): boolean;
  generateText(request: TextRequest): Promise<string>;
  generateStructured<T>(
    request: StructuredRequest,
    parse: (raw: string) => T,
  ): Promise<T>;
}

/* -------------------------------------------------------------------------- */
/* Errors                                                                     */
/* -------------------------------------------------------------------------- */

export type AiErrorCode =
  | "not_configured"
  | "network"
  | "timeout"
  | "aborted"
  | "http_error"
  | "empty_response"
  /**
   * The model spent its whole completion budget on hidden reasoning and never
   * emitted an answer. Distinct from `empty_response` because the fix is a
   * configuration change (disable reasoning, or raise the ceiling).
   */
  | "reasoning_budget_exhausted"
  | "invalid_output";

export class AiError extends Error {
  readonly code: AiErrorCode;
  /** HTTP status when the failure came from the provider. */
  readonly status?: number;

  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message);
    this.name = "AiError";
    this.code = code;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "AbortError") return true;
  const code = (error as { code?: unknown }).code;
  return code === "aborted";
}
