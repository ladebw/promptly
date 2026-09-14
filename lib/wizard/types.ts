/**
 * Rendering-level field types.
 *
 * `AiQuestion` (lib/ai/types) is the canonical question shape — it is what the
 * API returns and what the wizard stores. This module describes the slightly
 * different shape the existing form controls speak, plus the one adapter
 * between them. Keeping the adapter in one place is why the steps stay generic:
 * they never mention a specific question.
 */

import type { AiQuestion } from "@/lib/ai/types";

export type FieldKind =
  | "text"
  | "textarea"
  | "radio"
  | "select"
  | "cards"
  | "multiselect"
  | "boolean";

/** A single answer. Multi-select stores a list; boolean stores a flag. */
export type AnswerValue = string | string[] | boolean;
export type Answers = Record<string, AnswerValue>;

export interface FieldOption {
  value: string;
  label: string;
  /** Optional supporting copy, used by `cards` fields. */
  description?: string;
}

interface FieldBase {
  id: string;
  kind: FieldKind;
  label: string;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  /** Renders a live `n/total` counter and caps input length. */
  maxLength?: number;
}

export interface TextField extends FieldBase {
  kind: "text";
}

export interface TextAreaField extends FieldBase {
  kind: "textarea";
  rows?: number;
}

export interface RadioField extends FieldBase {
  kind: "radio";
  options: FieldOption[];
}

export interface SelectField extends FieldBase {
  kind: "select";
  options: FieldOption[];
}

export interface CardsField extends FieldBase {
  kind: "cards";
  options: FieldOption[];
}

export interface MultiSelectField extends FieldBase {
  kind: "multiselect";
  options: FieldOption[];
}

export interface BooleanField extends FieldBase {
  kind: "boolean";
}

export type WizardField =
  | TextField
  | TextAreaField
  | RadioField
  | SelectField
  | CardsField
  | MultiSelectField
  | BooleanField;

/** True for every field whose answer is picked from a fixed set. */
export function isOptionField(
  field: WizardField,
): field is RadioField | SelectField | CardsField | MultiSelectField {
  return (
    field.kind === "radio" ||
    field.kind === "select" ||
    field.kind === "cards" ||
    field.kind === "multiselect"
  );
}

const DEFAULT_TEXT_MAX = 400;

/** Adapts one API question to the control that can render it. */
export function toWizardField(question: AiQuestion): WizardField {
  const base = {
    id: question.id,
    label: question.label,
    placeholder: question.placeholder,
    helpText: question.helpText,
    required: question.required,
  };

  switch (question.type) {
    case "textarea":
      return {
        ...base,
        kind: "textarea",
        rows: 3,
        maxLength: question.maxLength ?? 600,
      };

    case "single_select":
      return { ...base, kind: "radio", options: question.options ?? [] };

    case "multi_select":
      return { ...base, kind: "multiselect", options: question.options ?? [] };

    case "boolean":
      return { ...base, kind: "boolean" };

    case "text":
    default:
      return {
        ...base,
        kind: "text",
        maxLength: question.maxLength ?? DEFAULT_TEXT_MAX,
      };
  }
}

export function toWizardFields(questions: AiQuestion[]): WizardField[] {
  return questions.map(toWizardField);
}

/* -------------------------------------------------------------------------- */
/* Answer helpers                                                             */
/* -------------------------------------------------------------------------- */

/** Human-readable form of any answer, used by review and prompt building. */
export function textOf(value: AnswerValue | undefined): string {
  if (value == null) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return Array.isArray(value) ? value.join(", ") : value;
}

export function listOf(value: AnswerValue | undefined): string[] {
  if (value == null || typeof value === "boolean") return [];
  return Array.isArray(value) ? value : value ? [value] : [];
}

/** True when a required question has not really been answered. */
export function isBlankAnswer(value: AnswerValue | undefined): boolean {
  if (value == null) return true;
  if (typeof value === "boolean") return false;
  if (Array.isArray(value)) return value.length === 0;
  return value.trim().length === 0;
}
