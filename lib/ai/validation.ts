import {
  ASPECT_RATIOS,
  LANGUAGES,
  PLATFORMS,
  TONES,
  VISUAL_STYLES,
} from "../wizard/options";
import {
  AiError,
  SELECT_QUESTION_TYPES,
  isQuestionType,
  type AiQuestion,
  type QuestionOption,
  type QuestionPlan,
  type StyleDefaults,
} from "./types";

/**
 * Strict validation for anything a model produced.
 *
 * Model output is untrusted input: it can be truncated, hallucinated, or
 * manipulated by whatever the user typed. Nothing reaches the UI until it has
 * been through here, and anything that fails makes the caller fall back to the
 * local planner.
 */

export const LIMITS = {
  intent: 48,
  summary: 300,
  knownEntries: 20,
  knownKey: 48,
  knownValue: 300,
  questions: 5,
  questionId: 40,
  questionLabel: 200,
  placeholder: 180,
  helpText: 260,
  optionValue: 48,
  optionLabel: 90,
  options: 8,
  maxLength: 4000,
} as const;

/** Cheap defence-in-depth against markup/script content in model output. */
const EXECUTABLE_PATTERNS = [
  /<\s*script/i,
  /<\s*\/\s*[a-z]/i,
  /javascript:/i,
  /data:text\/html/i,
  /\bon[a-z]+\s*=/i,
];

function fail(message: string): never {
  throw new AiError("invalid_output", message);
}

function hasExecutableContent(value: string): boolean {
  return EXECUTABLE_PATTERNS.some((pattern) => pattern.test(value));
}

/** Rejects control characters other than tab/newline, plus markup. */
function isSafeText(value: string): boolean {
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)) return false;
  return !hasExecutableContent(value);
}

function readString(
  value: unknown,
  field: string,
  max: number,
  { required = true }: { required?: boolean } = {},
): string {
  if (value == null) {
    if (required) fail(`Missing ${field}`);
    return "";
  }
  if (typeof value !== "string") fail(`${field} must be a string`);

  const trimmed = value.trim().replace(/\s+/g, " ");
  if (required && trimmed.length === 0) fail(`${field} must not be empty`);
  if (trimmed.length > max) fail(`${field} is too long`);
  if (!isSafeText(trimmed)) fail(`${field} contains unsupported content`);
  return trimmed;
}

function readOptionalString(
  value: unknown,
  field: string,
  max: number,
): string | undefined {
  if (value == null || value === "") return undefined;
  const result = readString(value, field, max, { required: false });
  return result.length > 0 ? result : undefined;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** "Main goal?" -> "main_goal" */
export function slugify(value: string, max: number): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max);
}

function readOptions(value: unknown, field: string): QuestionOption[] {
  if (!Array.isArray(value)) fail(`${field} needs options`);
  if (value.length < 2) fail(`${field} needs at least 2 options`);
  if (value.length > LIMITS.options) fail(`${field} has too many options`);

  const seen = new Set<string>();
  const options: QuestionOption[] = [];

  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      fail(`${field} options must be objects`);
    }
    const record = entry as Record<string, unknown>;
    const label = readString(record.label, `${field} option label`, LIMITS.optionLabel);
    const rawValue =
      readOptionalString(record.value, `${field} option value`, LIMITS.optionValue) ??
      slugify(label, LIMITS.optionValue);

    const optionValue = slugify(rawValue, LIMITS.optionValue) || slugify(label, LIMITS.optionValue);
    if (!optionValue) fail(`${field} option value is empty`);
    if (seen.has(optionValue)) continue;

    seen.add(optionValue);
    options.push({ value: optionValue, label });
  }

  if (options.length < 2) fail(`${field} needs at least 2 usable options`);
  return options;
}

function readQuestion(raw: unknown, index: number): AiQuestion {
  if (typeof raw !== "object" || raw === null) fail("Each question must be an object");
  const record = raw as Record<string, unknown>;

  const label = readString(record.label, `questions[${index}].label`, LIMITS.questionLabel);
  const type = record.type;
  if (!isQuestionType(type)) fail(`Unsupported question type: ${String(type)}`);

  const rawId = readOptionalString(record.id, `questions[${index}].id`, LIMITS.questionId);
  const id = slugify(rawId ?? label, LIMITS.questionId);
  const question: AiQuestion = {
    id: id || `q${index + 1}`,
    type,
    label,
    required: readBoolean(record.required, true),
  };

  const placeholder = readOptionalString(
    record.placeholder,
    `questions[${index}].placeholder`,
    LIMITS.placeholder,
  );
  if (placeholder) question.placeholder = placeholder;

  const helpText = readOptionalString(
    record.helpText ?? record.help_text,
    `questions[${index}].helpText`,
    LIMITS.helpText,
  );
  if (helpText) question.helpText = helpText;

  if (SELECT_QUESTION_TYPES.includes(type)) {
    question.options = readOptions(record.options, `questions[${index}].options`);
  } else if (Array.isArray(record.options) && record.options.length > 0) {
    // Options on a free-text question would render as a broken control.
    fail(`questions[${index}] is ${type} but carries options`);
  }

  const maxLength = record.maxLength ?? record.max_length;
  if (typeof maxLength === "number" && Number.isFinite(maxLength)) {
    const bounded = Math.min(Math.max(Math.trunc(maxLength), 20), LIMITS.maxLength);
    question.maxLength = bounded;
  }

  return question;
}

function readKnown(value: unknown): Record<string, string> {
  if (value == null) return {};
  if (typeof value !== "object" || Array.isArray(value)) fail("known must be an object");

  const known: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(known).length >= LIMITS.knownEntries) break;
    if (typeof entry !== "string") continue;
    const safeKey = slugify(key, LIMITS.knownKey);
    if (!safeKey) continue;
    const trimmed = entry.trim().replace(/\s+/g, " ");
    if (!trimmed || trimmed.length > LIMITS.knownValue || !isSafeText(trimmed)) continue;
    known[safeKey] = trimmed;
  }
  return known;
}

function readStyleDefaults(value: unknown): StyleDefaults | undefined {
  if (value == null || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;

  const defaults: StyleDefaults = {};
  const candidates: Array<[keyof StyleDefaults, Set<string>]> = [
    ["style", new Set(VISUAL_STYLES.map((option) => option.value))],
    ["platform", new Set(PLATFORMS.map((option) => option.value))],
    ["aspectRatio", new Set(ASPECT_RATIOS.map((option) => option.value))],
    ["tone", new Set(TONES.map((option) => option.value))],
    ["language", new Set(LANGUAGES.map((option) => option.value))],
  ];

  for (const [key, allowed] of candidates) {
    const raw = record[key] ?? record[key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)];
    if (typeof raw !== "string") continue;
    const normalised = raw.trim();
    if (allowed.has(normalised)) defaults[key] = normalised;
  }

  return Object.keys(defaults).length > 0 ? defaults : undefined;
}

export function validateQuestionPlan(input: unknown): QuestionPlan {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    fail("Question plan must be an object");
  }
  const record = input as Record<string, unknown>;

  const intent = slugify(
    readOptionalString(record.intent, "intent", LIMITS.intent) ?? "general_chat",
    LIMITS.intent,
  );

  const summary = readString(record.summary, "summary", LIMITS.summary);

  const rawQuestions = record.questions;
  const questions = validateQuestions(rawQuestions, { strict: true });

  const plan: QuestionPlan = {
    intent: intent || "general_chat",
    summary,
    known: readKnown(record.known),
    questions,
    source: "ai",
  };

  const styleDefaults = readStyleDefaults(record.styleDefaults ?? record.style_defaults);
  if (styleDefaults) plan.styleDefaults = styleDefaults;

  return plan;
}

/**
 * Shared question validator.
 *
 * `strict` enforces the planner contract (an array within the question limit,
 * ids de-duplicated). Non-strict mode is used to re-read questions that the
 * browser sent back or that were restored from storage: there, anything
 * unusable is dropped rather than thrown away wholesale.
 */
export function validateQuestions(
  value: unknown,
  { strict = false }: { strict?: boolean } = {},
): AiQuestion[] {
  if (!Array.isArray(value)) {
    if (strict) fail("questions must be an array");
    return [];
  }
  if (strict && value.length > LIMITS.questions) {
    fail(`At most ${LIMITS.questions} questions are allowed`);
  }

  const seen = new Set<string>();
  const questions: AiQuestion[] = [];

  for (const [index, entry] of value.slice(0, LIMITS.questions).entries()) {
    let question: AiQuestion;
    try {
      question = readQuestion(entry, index);
    } catch (error: unknown) {
      if (strict) throw error;
      continue;
    }

    // Unique ids: silently de-duplicate rather than throwing away the plan.
    let id = question.id;
    let suffix = 2;
    while (seen.has(id)) {
      id = `${question.id}_${suffix}`.slice(0, LIMITS.questionId);
      suffix += 1;
    }
    seen.add(id);
    questions.push({ ...question, id });
  }

  return questions;
}

/** Reads a `{ prompt, intent, modelHint }` payload from the model. */
export function validateGeneratePayload(input: unknown): {
  prompt: string;
  intent: string;
  modelHint: string | null;
} {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    fail("Generation result must be an object");
  }
  const record = input as Record<string, unknown>;

  const rawPrompt = record.prompt;
  if (typeof rawPrompt !== "string") fail("prompt must be a string");

  const prompt = rawPrompt
    .replace(/^\uFEFF/, "")
    .replace(/^\s*```[a-z]*\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();

  if (prompt.length < 40) fail("prompt is too short to be useful");
  if (prompt.length > 12_000) fail("prompt is too long");
  if (!isSafeText(prompt)) fail("prompt contains unsupported content");

  return {
    prompt,
    intent: slugify(
      readOptionalString(record.intent, "intent", LIMITS.intent) ?? "general_chat",
      LIMITS.intent,
    ),
    modelHint: readOptionalString(record.modelHint ?? record.model_hint, "modelHint", 80) ?? null,
  };
}
