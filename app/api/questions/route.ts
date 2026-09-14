import { NextResponse } from "next/server";
import {
  REQUEST_LIMITS,
  RequestLimitError,
  assertWithinLimit,
} from "@/lib/ai/limits";
import { planQuestions } from "@/lib/ai/questions";
import { isConfigured, readProviderConfig } from "@/lib/ai/provider";
import type { QuestionPlan } from "@/lib/ai/types";

/** The provider call needs the Node runtime and must never be cached. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/questions
 *
 * Provider status, so tooling can tell "no credentials configured" apart from
 * "the model failed". Never returns the key, the base URL or any secret — only
 * whether a usable configuration exists and which model it targets.
 */
export async function GET() {
  const config = readProviderConfig();

  return NextResponse.json(
    {
      configured: isConfigured(config),
      provider: "openai-compatible",
      model: config.model || null,
      reasoningEffort: config.reasoningEffort || null,
      jsonMode: config.jsonMode,
      limits: {
        ideaCharacters: REQUEST_LIMITS.ideaCharacters,
        questions: REQUEST_LIMITS.questions,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}

function fail(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

function readOptionalString(
  value: unknown,
  limit: "targetModelCharacters" | "languageCharacters",
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  assertWithinLimit(limit, trimmed.length);
  return trimmed;
}

/**
 * POST /api/questions
 *
 * Body: { idea: string, targetModel?: string, language?: string }
 * Returns a validated QuestionPlan. Always 200 for a usable idea — a provider
 * failure degrades to the deterministic plan rather than breaking the wizard.
 */
export async function POST(request: Request) {
  // TODO(rate-limit): consume a bucket for clientKey(request) here.

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > REQUEST_LIMITS.bodyBytes) {
    return fail(413, "payload_too_large", "That request was too large.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "invalid_json", "Send a JSON body.");
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return fail(400, "invalid_request", "Send a JSON object.");
  }

  const record = body as Record<string, unknown>;
  const rawIdea = record.idea;

  if (typeof rawIdea !== "string") {
    return fail(400, "invalid_request", "`idea` must be a string.");
  }

  const idea = rawIdea.trim();
  if (idea.length === 0) {
    return fail(400, "empty_idea", "Describe what you want to create.");
  }

  try {
    assertWithinLimit("ideaCharacters", idea.length);
  } catch (error: unknown) {
    if (error instanceof RequestLimitError) {
      return fail(
        413,
        "idea_too_long",
        `Keep the description under ${REQUEST_LIMITS.ideaCharacters} characters.`,
      );
    }
    throw error;
  }

  let targetModel: string | null;
  let language: string | null;
  try {
    targetModel = readOptionalString(record.targetModel ?? record.target_model, "targetModelCharacters");
    language = readOptionalString(record.language, "languageCharacters");
  } catch (error: unknown) {
    if (error instanceof RequestLimitError) {
      return fail(400, "invalid_request", "One of the optional fields was too long.");
    }
    throw error;
  }

  // Trusted system prompt + untrusted user message, one model call.
  const plan: QuestionPlan = await planQuestions({
    idea,
    targetModel,
    language,
    signal: request.signal,
  });

  return NextResponse.json(plan, {
    headers: {
      "cache-control": "no-store",
      "x-promptly-source": plan.source,
    },
  });
}
