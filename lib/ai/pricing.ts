/**
 * Token pricing and cost estimation.
 *
 * Rates are configuration, not code: the table below is only a default so the
 * evaluation report can produce numbers without extra setup. Anything real
 * should come from `AI_PRICE_*` environment variables, because a gateway's
 * contract rarely matches a vendor's public list.
 *
 * Nothing here is surfaced in the UI.
 */

import type { AiUsage } from "./types";

export interface ModelPricing {
  /** USD per 1M input tokens on a cache miss. */
  inputPerMillion: number;
  /** USD per 1M input tokens on a cache hit, when the provider reports it. */
  cachedInputPerMillion: number | null;
  /** USD per 1M output tokens. */
  outputPerMillion: number;
  currency: "USD";
  /** Where these numbers came from, so a report can be honest about them. */
  source: "env" | "default-table" | "unknown";
}

/**
 * Published DeepSeek rates, used as the default so a bare configuration still
 * produces a usable estimate.
 * https://www.promptfoo.dev/docs/providers/deepseek/
 */
const DEFAULT_TABLE: Record<string, Omit<ModelPricing, "currency" | "source">> = {
  "deepseek-v4-flash": {
    inputPerMillion: 0.14,
    cachedInputPerMillion: 0.0028,
    outputPerMillion: 0.28,
  },
  "deepseek-v4-pro": {
    inputPerMillion: 0.435,
    cachedInputPerMillion: 0.003625,
    outputPerMillion: 0.87,
  },
  // Legacy aliases of the two V4 Flash modes.
  "deepseek-chat": {
    inputPerMillion: 0.14,
    cachedInputPerMillion: 0.0028,
    outputPerMillion: 0.28,
  },
  "deepseek-reasoner": {
    inputPerMillion: 0.14,
    cachedInputPerMillion: 0.0028,
    outputPerMillion: 0.28,
  },
};

const UNKNOWN: ModelPricing = {
  inputPerMillion: 0,
  cachedInputPerMillion: null,
  outputPerMillion: 0,
  currency: "USD",
  source: "unknown",
};

function readRate(value: string | undefined): number | null {
  if (value == null || value.trim() === "") return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Resolves the rates for a model. Environment values always win, so the
 * estimate can be corrected without a code change.
 */
export function resolvePricing(
  model: string,
  env: NodeJS.ProcessEnv = process.env,
): ModelPricing {
  const envInput = readRate(env.AI_PRICE_INPUT_PER_1M);
  const envOutput = readRate(env.AI_PRICE_OUTPUT_PER_1M);
  const envCached = readRate(env.AI_PRICE_CACHED_INPUT_PER_1M);

  if (envInput !== null && envOutput !== null) {
    return {
      inputPerMillion: envInput,
      cachedInputPerMillion: envCached,
      outputPerMillion: envOutput,
      currency: "USD",
      source: "env",
    };
  }

  const known = DEFAULT_TABLE[model.trim().toLowerCase()];
  if (known) return { ...known, currency: "USD", source: "default-table" };

  return UNKNOWN;
}

/**
 * Cost of one call. Cached input is billed at its own rate when the provider
 * reports it and a rate is known; otherwise everything is billed as a miss,
 * which over-estimates rather than under-estimates.
 */
export function estimateCostUsd(
  usage: AiUsage | null | undefined,
  pricing: ModelPricing,
): number | null {
  if (!usage) return null;
  if (pricing.source === "unknown") return null;

  const cached = pricing.cachedInputPerMillion;
  const cachedTokens =
    cached === null ? 0 : Math.min(usage.cachedInputTokens, usage.inputTokens);
  const freshTokens = Math.max(usage.inputTokens - cachedTokens, 0);

  const inputCost =
    (freshTokens / 1_000_000) * pricing.inputPerMillion +
    (cachedTokens / 1_000_000) * (cached ?? pricing.inputPerMillion);
  const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputPerMillion;

  return inputCost + outputCost;
}

/** Cost per single prompt, small enough that fixed notation loses all detail. */
export function formatUsd(value: number | null | undefined, digits = 6): string {
  if (value == null || Number.isNaN(value)) return "n/a";
  if (value === 0) return "$0";
  return `$${value.toFixed(digits)}`;
}
