import {
  isOptionField,
  isBlankAnswer,
  listOf,
  textOf,
  type Answers,
  type WizardField,
} from "./types";

/**
 * Helpers shared by the details, review and generate steps.
 *
 * Everything here works from the field list the planner produced, so nothing
 * knows what any particular question is about.
 */

/** What the review summary prints for one field. */
export function reviewValueFor(field: WizardField, answers: Answers): string {
  if (isOptionField(field)) {
    return listOf(answers[field.id])
      .map(
        (value) =>
          field.options.find((option) => option.value === value)?.label ?? value,
      )
      .join(", ");
  }
  return textOf(answers[field.id]);
}

/** Required questions that are still unanswered. */
export function missingRequiredFields(
  fields: WizardField[],
  answers: Answers,
): WizardField[] {
  return fields.filter(
    (field) => field.required && isBlankAnswer(answers[field.id]),
  );
}

/** Answers reduced to the string form the API expects. */
export function serialiseAnswers(
  fields: WizardField[],
  answers: Answers,
): Record<string, string | string[]> {
  const payload: Record<string, string | string[]> = {};

  for (const field of fields) {
    const value = answers[field.id];
    if (isBlankAnswer(value)) continue;

    if (Array.isArray(value)) {
      if (value.length > 0) payload[field.id] = value;
      continue;
    }
    if (typeof value === "boolean") {
      payload[field.id] = value ? "Yes" : "No";
      continue;
    }
    const trimmed = value.trim();
    if (trimmed) payload[field.id] = trimmed;
  }

  return payload;
}
