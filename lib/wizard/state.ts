import type { PlanSource, StyleDefaults } from "@/lib/ai/types";
import type { AiQuestion } from "@/lib/ai/types";
import { validateQuestions } from "@/lib/ai/validation";
import type { Answers } from "./types";

/**
 * Everything the wizard knows.
 *
 * The question set is data, not code: `questions` holds whatever the planner
 * returned, and answers are keyed by question id. Nothing here is specific to
 * any particular kind of request.
 */
export interface WizardData {
  /** What the user typed on step 1. */
  idea: string;
  /** Intent reported by the planner. "" until the first plan arrives. */
  intent: string;
  /** One-line restatement of the request, from the planner. */
  summary: string;
  /** Facts the planner found in the request itself. */
  known: Record<string, string>;
  /** The questions still to answer. May legitimately be empty. */
  questions: AiQuestion[];
  /**
   * True once a plan has been produced. Tracked separately from
   * `questions.length` because "we planned and nothing was missing" is a real
   * outcome that must not trigger a re-plan on every mount.
   */
  hasPlan: boolean;
  /** The idea these questions were planned for, so we do not re-plan needlessly. */
  plannedForIdea: string;
  /** Whether the last plan came from the model or the local planner. */
  planSource: PlanSource | null;
  answers: Answers;

  /* Style and format step. */
  style: string;
  platform: string;
  aspectRatio: string;
  tone: string;
  language: string;
}

export const WIZARD_STORAGE_KEY = "promptly.wizard.v2";

/** Style and format defaults, also used when a plan suggests nothing better. */
export const DEFAULT_STYLE_SETTINGS: Required<StyleDefaults> = {
  style: "clean-minimal",
  platform: "instagram",
  aspectRatio: "1:1",
  tone: "persuasive",
  language: "english",
};

export function createEmptyState(): WizardData {
  return {
    idea: "",
    intent: "",
    summary: "",
    known: {},
    questions: [],
    hasPlan: false,
    plannedForIdea: "",
    planSource: null,
    answers: {},
    ...DEFAULT_STYLE_SETTINGS,
  };
}

/**
 * The demo scenario shipped with this build: the skincare Meta ad from the
 * design reference. Only the answers survive if the planner returns the same
 * question ids, which the local marketing blueprint does.
 */
export function createDemoState(): WizardData {
  return {
    ...createEmptyState(),
    idea: "Create a Meta ad for my skincare product",
    answers: {
      product: "Natural skincare cream",
      goal: "sales",
      audience: "Women, 25–40, interested in skincare and natural beauty",
      benefits:
        "Hydrating, natural ingredients, glowing skin, suitable for sensitive skin",
    },
  };
}

const STRING_FIELDS = [
  "idea",
  "intent",
  "summary",
  "style",
  "platform",
  "aspectRatio",
  "tone",
  "language",
  "plannedForIdea",
] as const;

/** Writes the current answers to localStorage so a refresh keeps progress. */
export function persistState(state: WizardData): void {
  try {
    window.localStorage.setItem(WIZARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or disabled — progress still works in memory.
  }
}

function readAnswers(value: unknown): Answers {
  if (typeof value !== "object" || value === null) return {};
  const answers: Answers = {};

  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string" || typeof entry === "boolean") {
      answers[key] = entry;
    } else if (Array.isArray(entry)) {
      answers[key] = entry.filter(
        (item): item is string => typeof item === "string",
      );
    }
  }
  return answers;
}

function readKnown(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null) return {};
  const known: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string" && key) known[key] = entry;
  }
  return known;
}

/** Defensive parse so a stale or hand-edited localStorage entry cannot crash the UI. */
export function parseStoredState(raw: string | null): WizardData | null {
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;

    const record = parsed as Record<string, unknown>;
    const state = createEmptyState();

    for (const key of STRING_FIELDS) {
      const value = record[key];
      if (typeof value === "string") state[key] = value;
    }

    state.answers = readAnswers(record.answers);
    state.known = readKnown(record.known);

    // Stored questions are re-validated: they are our own data, but old
    // versions of the app may have written a shape this build cannot render.
    state.questions = validateQuestions(record.questions);
    state.planSource =
      record.planSource === "ai" || record.planSource === "fallback"
        ? record.planSource
        : null;

    // Older entries predate `hasPlan`; infer it from whether questions survive.
    state.hasPlan =
      typeof record.hasPlan === "boolean"
        ? record.hasPlan
        : state.questions.length > 0;

    // A plan that no longer matches the stored questions would strand the user
    // on the details step, so treat it as unplanned.
    if (!state.hasPlan) state.plannedForIdea = "";

    return state;
  } catch {
    return null;
  }
}

/** Merges a fresh plan into state, dropping answers to questions that are gone. */
export function applyPlan(
  state: WizardData,
  plan: {
    intent: string;
    summary: string;
    known: Record<string, string>;
    questions: AiQuestion[];
    styleDefaults?: StyleDefaults;
    source: PlanSource;
  },
  idea: string,
): WizardData {
  const ids = new Set(plan.questions.map((question) => question.id));
  const answers: Answers = {};
  for (const [key, value] of Object.entries(state.answers)) {
    if (ids.has(key)) answers[key] = value;
  }

  return {
    ...state,
    intent: plan.intent,
    summary: plan.summary,
    known: plan.known,
    questions: plan.questions,
    hasPlan: true,
    plannedForIdea: idea,
    planSource: plan.source,
    answers,
    ...DEFAULT_STYLE_SETTINGS,
    ...(plan.styleDefaults ?? {}),
  };
}
