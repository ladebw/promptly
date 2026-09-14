import { composeLocalPrompt, type LocalPromptInput } from "./fallback-prompt";
import { extractJsonObject } from "./json";
import { logAi } from "./logger";
import { estimateCostUsd, resolvePricing } from "./pricing";
import {
  GENERATE_SYSTEM_PROMPT,
  buildGenerateUserMessage,
} from "./prompts/generate-system";
import { getProvider, readProviderConfig } from "./provider";
import {
  AiError,
  isAbortError,
  type AiMetrics,
  type AiUsage,
  type GenerateResponse,
} from "./types";
import { validateGeneratePayload } from "./validation";

export interface GenerateFinalPromptInput {
  idea: string;
  intent: string;
  summary?: string;
  known?: Record<string, string>;
  questionAnswers: Array<{ label: string; answer: string }>;
  style?: string;
  platform?: string;
  aspectRatio?: string;
  tone?: string;
  language?: string;
  targetModel?: string | null;
  signal?: AbortSignal;
}

function errorCode(error: unknown): string {
  if (error instanceof AiError) return error.code;
  if (isAbortError(error)) return "aborted";
  return "unknown";
}

function metricsFor(
  provider: string,
  model: string,
  started: number,
  usage: AiUsage | null,
  retried: boolean,
  errorCode?: string,
): AiMetrics {
  const metrics: AiMetrics = {
    provider,
    model,
    latencyMs: Date.now() - started,
    usage,
    estimatedCostUsd: estimateCostUsd(usage, resolvePricing(model)),
    retried,
  };
  if (errorCode) metrics.errorCode = errorCode;
  return metrics;
}

function fallback(
  input: GenerateFinalPromptInput,
  started: number,
  providerName: string,
  providerModel: string,
  code: string,
  usage: AiUsage | null,
  status?: number,
): GenerateResponse {
  const prompt = composeLocalPrompt(input as LocalPromptInput);
  const metrics = metricsFor(
    providerName,
    providerModel,
    started,
    usage,
    false,
    code,
  );

  logAi({
    route: "generate",
    outcome: "fallback",
    provider: providerName,
    model: providerModel,
    latencyMs: metrics.latencyMs,
    fallbackUsed: true,
    code,
    status,
    detail:
      `chars=${prompt.length}` +
      (usage ? ` tokens=${usage.inputTokens}/${usage.outputTokens}` : ""),
  });

  return {
    prompt,
    intent: input.intent || "general_chat",
    modelHint: input.targetModel ?? null,
    source: "fallback",
    metrics,
  };
}
/**
 * One model call. Writes the final optimised prompt, or composes a
 * deterministic one locally when the model is unavailable or unusable.
 */
export async function generateFinalPrompt(
  input: GenerateFinalPromptInput,
): Promise<GenerateResponse> {
  const started = Date.now();
  const provider = getProvider();

  if (!provider.isConfigured()) {
    return fallback(
      input,
      started,
      provider.name,
      provider.model,
      "not_configured",
      null,
    );
  }

  const config = readProviderConfig();
  // Holder rather than a bare `let`, so control-flow analysis keeps the type.
  const capture: { usage: AiUsage | null } = { usage: null };

  try {
    const result = await provider.generateStructured(
      {
        system: GENERATE_SYSTEM_PROMPT,
        user: buildGenerateUserMessage({
          idea: input.idea,
          intent: input.intent,
          known: input.known ?? {},
          summary: input.summary ?? "",
          questionAnswers: input.questionAnswers,
          style: input.style,
          platform: input.platform,
          aspectRatio: input.aspectRatio,
          tone: input.tone,
          language: input.language,
          targetModel: input.targetModel,
        }),
        maxTokens: config.maxTokensGenerate,
        temperature: 0.6,
        timeoutMs: config.generateTimeoutMs,
        signal: input.signal,
        onUsage: (reported) => {
          capture.usage = reported;
        },
      },
      (raw) => validateGeneratePayload(extractJsonObject(raw)),
    );

    const metrics = metricsFor(
      provider.name,
      provider.model,
      started,
      capture.usage,
      false,
    );

    logAi({
      route: "generate",
      outcome: "ok",
      provider: provider.name,
      model: provider.model,
      latencyMs: metrics.latencyMs,
      fallbackUsed: false,
      detail:
        `chars=${result.prompt.length}` +
        (capture.usage
          ? ` tokens=${capture.usage.inputTokens}/${capture.usage.outputTokens} reasoning=${capture.usage.reasoningTokens}`
          : ""),
    });

    return {
      prompt: result.prompt,
      intent: result.intent || input.intent || "general_chat",
      modelHint: result.modelHint ?? input.targetModel ?? null,
      source: "ai",
      metrics,
    };
  } catch (error: unknown) {
    if (input.signal?.aborted) throw error;

    return fallback(
      input,
      started,
      provider.name,
      provider.model,
      errorCode(error),
      capture.usage,
      error instanceof AiError ? error.status : undefined,
    );
  }
}
