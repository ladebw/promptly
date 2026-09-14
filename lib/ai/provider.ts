import {
  AiError,
  isAbortError,
  type AiProvider,
  type AiUsage,
  type StructuredRequest,
  type TextRequest,
} from "./types";

/**
 * An OpenAI-compatible chat provider driven entirely by environment variables.
 *
 * Pointing this at DeepSeek is configuration, not code:
 *
 *   AI_BASE_URL=https://api.deepseek.com
 *   AI_API_KEY=...
 *   AI_MODEL=deepseek-v4-flash
 *   AI_REASONING_EFFORT=none
 *
 * Nothing here is DeepSeek-specific, and no vendor SDK is involved — just
 * `fetch` against `POST {base}/chat/completions`.
 */

export interface ProviderConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  /** Ask for a JSON object response when the endpoint supports it. */
  jsonMode: boolean;
  /**
   * Value for the OpenAI-style `reasoning_effort` field. Empty means "do not
   * send the field at all", which keeps the provider compatible with endpoints
   * that reject unknown parameters.
   */
  reasoningEffort: string;
  questionTimeoutMs: number;
  generateTimeoutMs: number;
  maxTokensQuestions: number;
  maxTokensGenerate: number;
}

export const DEFAULT_QUESTION_TIMEOUT_MS = 18_000;
export const DEFAULT_GENERATE_TIMEOUT_MS = 30_000;
export const DEFAULT_MAX_TOKENS_QUESTIONS = 900;
export const DEFAULT_MAX_TOKENS_GENERATE = 1_200;

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function readFlag(value: string | undefined, fallback: boolean): boolean {
  if (value == null || value === "") return fallback;
  return !["0", "false", "off", "no"].includes(value.toLowerCase());
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function readProviderConfig(
  env: NodeJS.ProcessEnv = process.env,
): ProviderConfig {
  return {
    apiKey: (env.AI_API_KEY ?? "").trim(),
    baseUrl: trimSlash((env.AI_BASE_URL ?? "").trim()),
    model: (env.AI_MODEL ?? "").trim(),
    jsonMode: readFlag(env.AI_JSON_MODE, true),
    reasoningEffort: (env.AI_REASONING_EFFORT ?? "").trim().toLowerCase(),
    questionTimeoutMs: readPositiveInt(
      env.AI_QUESTION_TIMEOUT_MS,
      DEFAULT_QUESTION_TIMEOUT_MS,
    ),
    generateTimeoutMs: readPositiveInt(
      env.AI_GENERATE_TIMEOUT_MS,
      DEFAULT_GENERATE_TIMEOUT_MS,
    ),
    maxTokensQuestions: readPositiveInt(
      env.AI_MAX_TOKENS_QUESTIONS,
      DEFAULT_MAX_TOKENS_QUESTIONS,
    ),
    maxTokensGenerate: readPositiveInt(
      env.AI_MAX_TOKENS_GENERATE,
      DEFAULT_MAX_TOKENS_GENERATE,
    ),
  };
}

export function isConfigured(config: ProviderConfig): boolean {
  return Boolean(config.apiKey && config.baseUrl && config.model);
}

/** Combines an optional caller signal with a hard timeout. */
function withTimeout(
  timeoutMs: number,
  signal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

interface ChatCompletionChoice {
  message?: { content?: unknown; reasoning_content?: unknown };
  finish_reason?: unknown;
}

interface ChatCompletionUsage {
  prompt_tokens?: unknown;
  completion_tokens?: unknown;
  total_tokens?: unknown;
  prompt_cache_hit_tokens?: unknown;
  completion_tokens_details?: { reasoning_tokens?: unknown } | null;
}

interface ChatCompletionBody {
  choices?: ChatCompletionChoice[];
  usage?: ChatCompletionUsage;
  error?: { message?: unknown };
}

interface Completion {
  content: string;
  usage: AiUsage | null;
}

function readUsage(raw: ChatCompletionUsage | undefined): AiUsage | null {
  if (!raw || typeof raw !== "object") return null;

  const num = (value: unknown): number =>
    typeof value === "number" && Number.isFinite(value) ? value : 0;

  const inputTokens = num(raw.prompt_tokens);
  const outputTokens = num(raw.completion_tokens);
  if (inputTokens === 0 && outputTokens === 0) return null;

  return {
    inputTokens,
    outputTokens,
    cachedInputTokens: num(raw.prompt_cache_hit_tokens),
    reasoningTokens: num(raw.completion_tokens_details?.reasoning_tokens),
    totalTokens: num(raw.total_tokens) || inputTokens + outputTokens,
  };
}

export class OpenAiCompatibleProvider implements AiProvider {
  readonly name = "openai-compatible";
  readonly model: string;

  private readonly config: ProviderConfig;

  constructor(config: ProviderConfig = readProviderConfig()) {
    this.config = config;
    this.model = config.model;
  }

  isConfigured(): boolean {
    return isConfigured(this.config);
  }

  private endpoint(): string {
    return `${this.config.baseUrl}/chat/completions`;
  }

  private async complete(
    request: TextRequest,
    maxTokens: number,
    jsonMode: boolean,
  ): Promise<Completion> {
    if (!this.isConfigured()) {
      throw new AiError(
        "not_configured",
        "AI provider is not configured (AI_API_KEY / AI_BASE_URL / AI_MODEL)",
      );
    }

    const timeout = withTimeout(
      request.timeoutMs ?? this.config.generateTimeoutMs,
      request.signal,
    );

    const payload: Record<string, unknown> = {
      model: this.config.model,
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.user },
      ],
      temperature: request.temperature ?? 0.4,
      max_tokens: maxTokens,
      stream: false,
    };
    if (jsonMode) payload.response_format = { type: "json_object" };
    // Only sent when configured: some OpenAI-compatible endpoints reject
    // parameters they do not know.
    if (this.config.reasoningEffort) {
      payload.reasoning_effort = this.config.reasoningEffort;
    }

    let response: Response;
    try {
      response = await fetch(this.endpoint(), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: timeout.signal,
      });
    } catch (error: unknown) {
      if (isAbortError(error)) {
        if (request.signal?.aborted) {
          throw new AiError("aborted", "Request cancelled by the caller");
        }
        throw new AiError("timeout", "The model did not answer in time");
      }
      throw new AiError("network", "Could not reach the model provider");
    } finally {
      timeout.cleanup();
    }

    if (!response.ok) {
      // Body text is not surfaced to callers: it can echo the prompt back.
      throw new AiError(
        "http_error",
        `Provider responded with ${response.status}`,
        response.status,
      );
    }

    let body: ChatCompletionBody;
    try {
      body = (await response.json()) as ChatCompletionBody;
    } catch {
      throw new AiError("invalid_output", "Provider returned a non-JSON body");
    }

    const choice = body.choices?.[0];
    const content = choice?.message?.content;
    const reasoning = choice?.message?.reasoning_content;
    const usage = readUsage(body.usage);
    if (usage && request.onUsage) request.onUsage(usage);

    if (typeof content !== "string" || content.trim().length === 0) {
      // A reasoning model that spends its whole budget thinking returns an
      // empty answer with finish_reason "length". That is a configuration
      // problem, not an outage, so it gets its own code.
      const spentOnReasoning =
        typeof reasoning === "string" && reasoning.trim().length > 0;
      if (spentOnReasoning || choice?.finish_reason === "length") {
        throw new AiError(
          "reasoning_budget_exhausted",
          "The model used its whole output budget without answering",
        );
      }
      throw new AiError("empty_response", "Provider returned an empty answer");
    }

    return { content, usage };
  }

  async generateText(request: TextRequest): Promise<string> {
    const result = await this.complete(
      request,
      request.maxTokens ?? this.config.maxTokensGenerate,
      false,
    );
    return result.content;
  }

  async generateStructured<T>(
    request: StructuredRequest,
    parse: (raw: string) => T,
  ): Promise<T> {
    const result = await this.complete(
      request,
      request.maxTokens ?? this.config.maxTokensQuestions,
      this.config.jsonMode,
    );

    try {
      return parse(result.content);
    } catch (error: unknown) {
      if (error instanceof AiError) throw error;
      throw new AiError("invalid_output", "Model output failed validation");
    }
  }
}

/** Shared provider instance — cheap to construct and safe to reuse. */
let cached: AiProvider | null = null;

export function getProvider(): AiProvider {
  if (!cached) cached = new OpenAiCompatibleProvider();
  return cached;
}

/** Testing seam: lets a check swap in a stub provider. */
export function setProvider(provider: AiProvider | null): void {
  cached = provider;
}
