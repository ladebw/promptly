"use client";

import { cn } from "@/lib/cn";
import type { FieldOption } from "@/lib/wizard/types";
import { FIELD_ERROR_CLASS } from "./TextInput";

export interface MultiSelectProps {
  label: string;
  name: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: FieldOption[];
  error?: string;
}

/** Chip-style multi select built on real checkboxes for keyboard support. */
export function MultiSelect({
  label,
  name,
  values,
  onChange,
  options,
  error,
}: MultiSelectProps) {
  function toggle(value: string) {
    onChange(
      values.includes(value)
        ? values.filter((entry) => entry !== value)
        : [...values, value],
    );
  }

  return (
    <fieldset>
      <legend className="mb-2.5 text-[12.5px] font-semibold tracking-[-0.01em] text-ink">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "p-selectable inline-flex cursor-pointer select-none items-center gap-2.5 rounded-[13px] border px-3.5 py-2.5 text-[12.5px] transition duration-150",
                checked
                  ? "border-accent/70 bg-accent-lighter text-ink"
                  : "border-line bg-card text-ink-soft hover:-translate-y-px hover:border-line-strong hover:text-ink",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => toggle(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-[15px] w-[15px] shrink-0 place-items-center rounded-[5px] border transition duration-150",
                  checked ? "border-accent bg-accent" : "border-line-strong bg-white/70",
                )}
              >
                <svg
                  viewBox="0 0 12 12"
                  className={cn(
                    "h-2.5 w-2.5 text-white transition-opacity duration-150",
                    checked ? "opacity-100" : "opacity-0",
                  )}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 6.4 4.8 8.7 9.5 3.6" />
                </svg>
              </span>
              {option.label}
            </label>
          );
        })}
      </div>
      {error ? <p className={FIELD_ERROR_CLASS}>{error}</p> : null}
    </fieldset>
  );
}
