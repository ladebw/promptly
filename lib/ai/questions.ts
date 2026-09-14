import { extractJsonObject } from "./json";
import { logAi } from "./logger";
import { buildFallbackPlan } from "./plan";
import { estimateCostUsd, resolvePricing } from "./pricing";
import {
  QUESTION_SYSTEM_PROMPT,
  buildQuestionUserMessage,
} from "./prompts/question-system";
import { getProvider, readProviderConfig } from "./provider";
import {
  AiError,
  isAbortError,
  type AiMetrics,
  type AiUsage,
  type QuestionPlan,
} from "./types";
import { validateQuestionPlan } from "./validation";

export interface PlanQuestionsInput {
  idea: string;
  targetModel?: string | null;
  language?: string | null;
  /** Cancels the provider call when the browser goes away. */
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

/**
 * One model call. Produces the questions that are genuinely still missing —
 * or falls back to the deterministic planner on any failure.
 *
 * This never throws for provider problems: an unusable AI answer must not break
 * the wizard. A caller-initiated abort is re-thrown so the route can stop.
 */
export async function planQuestions(
  input: PlanQuestionsInput,
): Promise<QuestionPlan> {
  const started = Date.now();
  const provider = getProvider();

  if (!provider.isConfigured()) {
    logAi({
      route: "questions",
      outcome: "fallback",
      provider: provider.name,
      model: provider.model,
      latencyMs: Date.now() - started,
      fallbackUsed: true,
      code: "not_configured",
    });
    const plan = buildFallbackPlan(input.idea);
    plan.metrics = metricsFor(provider.name, provider.model, started, null, false);
    return plan;
  }

  const config = readProviderConfig();
  // A holder rather than a bare `let`: control-flow analysis cannot see the
  // assignment made inside the callback and would narrow the variable away.
  const capture: { usage: AiUsage | null } = { usage: null };

  try {
    const plan = await provider.generateStructured(
      {
        system: QUESTION_SYSTEM_PROMPT,
        user: buildQuestionUserMessage({
          idea: input.idea,
          targetModel: input.targetModel,
          language: input.language,
        }),
        maxTokens: config.maxTokensQuestions,
        temperature: 0.3,
        timeoutMs: config.questionTimeoutMs,
        signal: input.signal,
        onUsage: (reported) => {
          capture.usage = reported;
        },
      },
      (raw) => validateQuestionPlan(extractJsonObject(raw)),
    );

    plan.metrics = metricsFor(
      provider.name,
      provider.model,
      started,
      capture.usage,
      false,
    );

    logAi({
      route: "questions",
      outcome: "ok",
      provider: provider.name,
      model: provider.model,
      latencyMs: plan.metrics.latencyMs,
      fallbackUsed: false,
      detail:
        `intent=${plan.intent} questions=${plan.questions.length}` +
        (capture.usage
          ? ` tokens=${capture.usage.inputTokens}/${capture.usage.outputTokens} reasoning=${capture.usage.reasoningTokens}`
          : ""),
    });
    return plan;
  } catch (error: unknown) {
    // The client navigated away — nothing to recover, let the route unwind.
    if (input.signal?.aborted) throw error;

    const status = error instanceof AiError ? error.status : undefined;
    logAi({
      route: "questions",
      outcome: "fallback",
      provider: provider.name,
      model: provider.model,
      latencyMs: Date.now() - started,
      fallbackUsed: true,
      code: errorCode(error),
      status,
      detail: capture.usage
        ? `tokens=${capture.usage.inputTokens}/${capture.usage.outputTokens} reasoning=${capture.usage.reasoningTokens}`
        : undefined,
    });

    const plan = buildFallbackPlan(input.idea);
    plan.metrics = metricsFor(
      provider.name,
      provider.model,
      started,
      capture.usage,
      false,
      errorCode(error),
    );
    return plan;
  }
}
