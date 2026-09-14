import { composeLocalPrompt } from "./fallback-prompt";
import { buildFallbackPlan } from "./plan";
import type { GenerateResponse, QuestionPlan } from "./types";

/**
 * Browser-side access to the Promptly AI routes.
 *
 * Every call degrades to the local implementation when the route cannot be
 * reached at all (offline, route erroring, deployment without the API). That is
 * a different failure from the route's own fallback: this one covers the case
 * where the request never lands.
 */

const QUESTION_TIMEOUT_MS = 20_000;
const GENERATE_TIMEOUT_MS = 35_000;

function combineSignals(timeoutMs: number, signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  if (!signal) return timeout;
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([signal, timeout]);
  }
  return signal;
}

async function postJson(
  path: string,
  payload: unknown,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: combineSignals(timeoutMs, signal),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Route ${path} responded with ${response.status}`);
  }

  return (await response.json()) as unknown;
}

export interface RequestPlanInput {
  idea: string;
  targetModel?: string | null;
  language?: string | null;
  signal?: AbortSignal;
}

/**
 * Asks the API for the questions that are still missing.
 * Falls back to the local planner if the route is unreachable.
 */
export async function requestQuestionPlan(
  input: RequestPlanInput,
): Promise<QuestionPlan> {
  try {
    const data = await postJson(
      "/api/questions",
      {
        idea: input.idea,
        targetModel: input.targetModel ?? undefined,
        language: input.language ?? undefined,
      },
      QUESTION_TIMEOUT_MS,
      input.signal,
    );

    const plan = data as QuestionPlan;
    if (
      !plan ||
      typeof plan !== "object" ||
      !Array.isArray(plan.questions) ||
      typeof plan.intent !== "string"
    ) {
      throw new Error("Malformed question plan");
    }

    return plan;
  } catch (error: unknown) {
    if (input.signal?.aborted) throw error;
    return buildFallbackPlan(input.idea);
  }
}

export interface RequestGenerateInput {
  idea: string;
  intent: string;
  summary?: string;
  known?: Record<string, string>;
  questions: Array<{
    id: string;
    type: string;
    label: string;
    required: boolean;
    /** Needed so option values can be rendered as their human labels. */
    options?: Array<{ value: string; label: string }>;
  }>;
  answers: Record<string, string | string[]>;
  style?: string;
  platform?: string;
  aspectRatio?: string;
  tone?: string;
  language?: string;
  targetModel?: string | null;
  signal?: AbortSignal;
}

/**
 * Asks the API for the final prompt.
 * Falls back to the deterministic composer if the route is unreachable.
 */
export async function requestGeneratedPrompt(
  input: RequestGenerateInput,
): Promise<GenerateResponse> {
  try {
    const data = await postJson(
      "/api/generate",
      {
        idea: input.idea,
        intent: input.intent,
        summary: input.summary,
        known: input.known,
        questions: input.questions,
        answers: input.answers,
        style: input.style,
        platform: input.platform,
        aspectRatio: input.aspectRatio,
        tone: input.tone,
        language: input.language,
        targetModel: input.targetModel ?? undefined,
      },
      GENERATE_TIMEOUT_MS,
      input.signal,
    );

    const result = data as GenerateResponse;
    if (!result || typeof result.prompt !== "string" || result.prompt.trim().length === 0) {
      throw new Error("Malformed generation result");
    }

    return result;
  } catch (error: unknown) {
    if (input.signal?.aborted) throw error;

    const questionAnswers = input.questions
      .map((question) => {
        const answer = input.answers[question.id];
        const values = Array.isArray(answer) ? answer : [answer];
        // Render option values as the label the user saw, so internal slugs
        // never end up in the fallback prompt.
        const rendered = values
          .filter((value): value is string => typeof value === "string" && value.length > 0)
          .map(
            (value) =>
              question.options?.find((option) => option.value === value)?.label ?? value,
          )
          .join(", ");
        return { label: question.label, answer: rendered };
      })
      .filter((entry) => entry.answer.trim().length > 0);

    return {
      prompt: composeLocalPrompt({
        idea: input.idea,
        intent: input.intent,
        summary: input.summary,
        known: input.known,
        questionAnswers,
        style: input.style,
        platform: input.platform,
        aspectRatio: input.aspectRatio,
        tone: input.tone,
        language: input.language,
        targetModel: input.targetModel ?? null,
      }),
      intent: input.intent || "general_chat",
      modelHint: input.targetModel ?? null,
      source: "fallback",
    };
  }
}
