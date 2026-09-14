"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

export const FIELD_LABEL_CLASS =
  "mb-2 block text-[12.5px] font-semibold tracking-[-0.01em] text-ink";

export const FIELD_ERROR_CLASS = "mt-1.5 text-[11.5px] text-[#c0573a]";

export interface TextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  maxLength?: number;
  /** Visually hide the label while keeping it available to screen readers. */
  hideLabel?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "email" | "url" | "search";
  className?: string;
  id?: string;
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  maxLength,
  hideLabel,
  autoComplete,
  inputMode,
  className,
  id,
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy: string[] = [];
  if (hint) describedBy.push(`${inputId}-hint`);
  if (error) describedBy.push(`${inputId}-error`);

  return (
    <div className={cn("w-full", className)}>
      <label
        htmlFor={inputId}
        className={cn(FIELD_LABEL_CLASS, hideLabel && "sr-only")}
      >
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy.length ? describedBy.join(" ") : undefined}
        className={cn(
          "p-field h-11 px-3.5",
          error && "border-[#d98a70]",
        )}
      />
      {hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-[11.5px] text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className={FIELD_ERROR_CLASS}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
