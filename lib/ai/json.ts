import { AiError } from "./types";

/**
 * Models occasionally wrap JSON in prose or a markdown fence. This pulls out
 * the first balanced-enough object literal and parses it, without ever
 * evaluating anything.
 */
export function extractJsonObject(raw: string): unknown {
  const text = raw.replace(/^\uFEFF/, "").trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();

  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new AiError("invalid_output", "No JSON object found in the answer");
  }

  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new AiError("invalid_output", "The answer was not valid JSON");
  }
}
