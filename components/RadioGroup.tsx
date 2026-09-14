"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import type { FieldOption } from "@/lib/wizard/types";
import { FIELD_ERROR_CLASS } from "./TextInput";

export interface RadioGroupProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: FieldOption[];
  error?: string;
  columns?: string;
}

export function RadioGroup({
  label,
  name,
  value,
  onChange,
  options,
  error,
  columns,
}: RadioGroupProps) {
  const groupId = useId();
  const errorId = `${groupId}-error`;

  return (
    <fieldset
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-2.5 text-[12.5px] font-semibold tracking-[-0.01em] text-ink">
        {label}
      </legend>
      <div
        className={cn(
          "flex flex-wrap gap-2.5",
          columns ?? "flex-col sm:flex-row sm:flex-wrap",
        )}
      >
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "p-selectable inline-flex cursor-pointer select-none items-center gap-2.5 rounded-[13px] border px-3.5 py-2.5 text-[12.5px] transition duration-150",
                checked
                  ? "border-accent/70 bg-accent-lighter text-ink shadow-[0_8px_20px_-16px_rgba(247,124,64,0.95)]"
                  : "border-line bg-card text-ink-soft hover:-translate-y-px hover:border-line-strong hover:text-ink",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full border transition duration-150",
                  checked ? "border-accent" : "border-line-strong bg-white/70",
                )}
              >
                <span
                  className={cn(
                    "h-[7px] w-[7px] rounded-full bg-accent transition-transform duration-150",
                    checked ? "scale-100" : "scale-0",
                  )}
                />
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
