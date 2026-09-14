"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import type { FieldOption } from "@/lib/wizard/types";
import { FIELD_LABEL_CLASS } from "./TextInput";

export interface SelectInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FieldOption[];
  hideLabel?: boolean;
  className?: string;
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
  hideLabel,
  className,
}: SelectInputProps) {
  const selectId = useId();

  return (
    <div className={cn("w-full", className)}>
      <label
        htmlFor={selectId}
        className={cn(FIELD_LABEL_CLASS, hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="p-field h-11 cursor-pointer appearance-none pl-3.5 pr-9"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.9}
        />
      </div>
    </div>
  );
}
