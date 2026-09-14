import { NextResponse } from "next/server";
import { generateFinalPrompt } from "@/lib/ai/generate";
import {
  REQUEST_LIMITS,
  RequestLimitError,
  assertWithinLimit,
} from "@/lib/ai/limits";
import {
  SELECT_QUESTION_TYPES,
  isQuestionType,
  type AiQuestion,
  type GenerateResponse,
} from "@/lib/ai/types";
import { slugify } from "@/lib/ai/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

/** Defensive re-read of the questions echo; the client sends back what it rendered. */
function readQuestions(value: unknown): AiQuestion[] {
  if (!Array.isArray(value)) return [];
  const questions: AiQuestion[] = [];

  for (const entry of value.slice(0, REQUEST_LIMITS.questions)) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (!isQuestionType(record.type)) continue;

    const label = typeof record.label === "string" ? record.label.trim() : "";
    if (!label) continue;

    const id = slugify(
      typeof record.id === "string" && record.id ? record.id : label,
      40,
    );
    if (!id) continue;

    const question: AiQuestion = {
      id,
      type: record.type,
      label: label.slice(0, 200),
      required: record.required === true,
    };

    if (SELECT_QUESTION_TYPES.includes(record.type) && Array.isArray(record.options)) {
      const options = record.options
        .slice(0, 8)
        .map((option) => {
          if (typeof option !== "object" || option === null) return null;
          const item = option as Record<string, unknown>;
          const optionLabel =
            typeof item.label === "string" ? item.label.trim().slice(0, 90) : "";
          const optionValue =
            typeof item.value === "string" && item.value.trim()
              ? slugify(item.value, 48)
              : slugify(optionLabel, 48);
          if (!optionValue || !optionLabel) return null;
          return { value: optionValue, label: optionLabel };
        })
        .filter((option): option is { value: string; label: string } => option !== null);

      if (options.length >= 2) question.options = options;
    }

    questions.push(question);
  }

  return questions;
}

/** Answers arrive as a flat map; anything oversized is dropped, not rejected. */
function readAnswers(value: unknown): Record<string, string | string[]> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};

  const answers: Record<string, string | string[]> = {};
  let total = 0;

  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(answers).length >= REQUEST_LIMITS.answers) break;
    const id = slugify(key, 40);
    if (!id) continue;

    if (typeof entry === "string") {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const clipped = trimmed.slice(0, REQUEST_LIMITS.answerCharacters);
      total += clipped.length;
      if (total > REQUEST_LIMITS.answersCharacters) break;
      answers[id] = clipped;
      continue;
    }

    if (Array.isArray(entry)) {
      const list = entry
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 12);
      if (list.length === 0) continue;
      total += list.join(", ").length;
      if (total > REQUEST_LIMITS.answersCharacters) break;
      answers[id] = list;
      continue;
    }

    if (typeof entry === "boolean") answers[id] = entry ? "Yes" : "No";
  }

  return answers;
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
 * POST /api/generate
 *
 * Body: { idea, intent, questions, answers, targetModel? }
 * Returns { prompt, intent, modelHint, source }. One model call; a provider
 * failure degrades to a deterministic prompt instead of an error.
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
  const rawIdea = typeof record.idea === "string" ? record.idea.trim() : "";

  const questions = readQuestions(record.questions);
  const answers = readAnswers(record.answers);

  // The idea may be empty when the wizard collected everything through
  // questions, so require at least one of the two.
  if (!rawIdea && Object.keys(answers).length === 0) {
    return fail(400, "empty_request", "There is nothing to generate from yet.");
  }

  try {
    assertWithinLimit("ideaCharacters", rawIdea.length);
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
    targetModel = readOptionalString(
      record.targetModel ?? record.target_model,
      "targetModelCharacters",
    );
    language = readOptionalString(record.language, "languageCharacters");
  } catch (error: unknown) {
    if (error instanceof RequestLimitError) {
      return fail(400, "invalid_request", "One of the optional fields was too long.");
    }
    throw error;
  }

  const known: Record<string, string> = {};
  if (typeof record.known === "object" && record.known !== null && !Array.isArray(record.known)) {
    for (const [key, entry] of Object.entries(record.known as Record<string, unknown>)) {
      if (typeof entry !== "string") continue;
      const safeKey = slugify(key, 48);
      const value = entry.trim().slice(0, 300);
      if (safeKey && value) known[safeKey] = value;
    }
  }

  // Answers arrive as option values ("under_1k"). Rendering them as the label
  // the user actually saw ("Under $1,000") keeps internal slugs out of the
  // generated prompt, which matters most on the local fallback path where the
  // answer is echoed verbatim.
  const questionAnswers = questions
    .map((question) => {
      const answer = answers[question.id];
      const values = Array.isArray(answer) ? answer : [answer];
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

  const result: GenerateResponse = await generateFinalPrompt({
    idea: rawIdea,
    intent:
      slugify(typeof record.intent === "string" ? record.intent : "", 48) ||
      "general_chat",
    summary: typeof record.summary === "string" ? record.summary.slice(0, 300) : "",
    known,
    questionAnswers,
    style: nullString(record.style),
    platform: nullString(record.platform),
    aspectRatio: nullString(record.aspectRatio ?? record.aspect_ratio),
    tone: nullString(record.tone),
    language: language ?? undefined,
    targetModel,
    signal: request.signal,
  });

  return NextResponse.json(result, {
    headers: {
      "cache-control": "no-store",
      "x-promptly-source": result.source,
    },
  });
}

function nullString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, 48) : undefined;
}
