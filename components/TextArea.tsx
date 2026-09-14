"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import {
  FIELD_ERROR_CLASS,
  FIELD_LABEL_CLASS,
  type TextInputProps,
} from "./TextInput";

export interface TextAreaProps
  extends Omit<TextInputProps, "inputMode" | "autoComplete"> {
  rows?: number;
  /** Minimum height in pixels. The goal field is intentionally taller. */
  minHeight?: number;
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  maxLength,
  hideLabel,
  rows = 4,
  minHeight = 104,
  className,
  id,
}: TextAreaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy: string[] = [];
  if (hint) describedBy.push(`${fieldId}-hint`);
  if (error) describedBy.push(`${fieldId}-error`);

  return (
    <div className={cn("w-full", className)}>
      <label
        htmlFor={fieldId}
        className={cn(FIELD_LABEL_CLASS, hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div className="relative">
        <textarea
          id={fieldId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={rows}
          style={{ minHeight }}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            describedBy.length ? describedBy.join(" ") : undefined
          }
          className={cn(
            "p-field resize-none px-4 py-3.5 pb-8 leading-[1.65]",
            error && "border-[#d98a70]",
          )}
        />
        {maxLength ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-4 text-[11px] tabular-nums text-ink-muted"
          >
            {value.length}/{maxLength}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-[11.5px] text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId}-error`} className={FIELD_ERROR_CLASS}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
