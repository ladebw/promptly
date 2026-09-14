"use client";

import { ChoiceCard } from "@/components/ChoiceCard";
import { MultiSelect } from "@/components/MultiSelect";
import { RadioGroup } from "@/components/RadioGroup";
import { SelectInput } from "@/components/SelectInput";
import { TextArea } from "@/components/TextArea";
import { TextInput, FIELD_ERROR_CLASS } from "@/components/TextInput";
import {
  listOf,
  textOf,
  type AnswerValue,
  type WizardField,
} from "@/lib/wizard/types";

interface FieldRendererProps {
  field: WizardField;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  error?: string;
}

/**
 * Renders any schema field. Adding a new field kind means adding one case here
 * and nothing else — steps stay schema-agnostic.
 */
export function FieldRenderer({
  field,
  value,
  onChange,
  error,
}: FieldRendererProps) {
  switch (field.kind) {
    case "text":
      return (
        <TextInput
          label={field.label}
          value={textOf(value)}
          onChange={onChange}
          placeholder={field.placeholder}
          hint={field.helpText}
          error={error}
          maxLength={field.maxLength}
        />
      );

    case "textarea":
      return (
        <TextArea
          label={field.label}
          value={textOf(value)}
          onChange={onChange}
          placeholder={field.placeholder}
          hint={field.helpText}
          error={error}
          maxLength={field.maxLength}
          rows={field.rows}
        />
      );

    case "radio":
      return (
        <RadioGroup
          label={field.label}
          name={field.id}
          value={textOf(value)}
          onChange={onChange}
          options={field.options}
          error={error}
        />
      );

    case "select":
      return (
        <SelectInput
          label={field.label}
          value={textOf(value)}
          onChange={onChange}
          options={field.options}
        />
      );

    case "multiselect":
      return (
        <MultiSelect
          label={field.label}
          name={field.id}
          values={listOf(value)}
          onChange={onChange}
          options={field.options}
          error={error}
        />
      );

    case "boolean": {
      const current = typeof value === "boolean" ? (value ? "yes" : "no") : "";
      return (
        <RadioGroup
          label={field.label}
          name={field.id}
          value={current}
          onChange={(next) => onChange(next === "yes")}
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ]}
          error={error}
        />
      );
    }

    case "cards":
      return (
        <fieldset>
          <legend className="mb-2.5 text-[12.5px] font-semibold tracking-[-0.01em] text-ink">
            {field.label}
          </legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {field.options.map((option) => (
              <ChoiceCard
                key={option.value}
                name={field.id}
                value={option.value}
                selected={option.value === textOf(value)}
                onSelect={onChange}
                title={option.label}
                description={option.description}
              />
            ))}
          </div>
          {error ? <p className={FIELD_ERROR_CLASS}>{error}</p> : null}
        </fieldset>
      );

    default:
      return null;
  }
}
