"use client";

import { cn } from "@/lib/cn";

export interface ChoiceCardProps {
  name: string;
  value: string;
  selected: boolean;
  onSelect: (value: string) => void;
  title: string;
  description?: string;
  /** Thumbnail or icon rendered above the label. */
  media?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}

/**
 * Selectable tile used by the visual-style picker and by `cards` schema fields.
 * Built on a hidden native radio so arrow-key navigation works for free.
 */
export function ChoiceCard({
  name,
  value,
  selected,
  onSelect,
  title,
  description,
  media,
  align = "left",
  className,
}: ChoiceCardProps) {
  return (
    <label
      className={cn(
        "p-selectable group flex cursor-pointer select-none flex-col overflow-hidden rounded-[16px] border p-2.5 transition duration-150",
        selected
          ? "border-accent/70 bg-accent-lighter shadow-[0_12px_26px_-20px_rgba(247,124,64,1)]"
          : "border-line bg-card hover:-translate-y-px hover:border-line-strong hover:shadow-soft",
        align === "center" && "items-center text-center",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      {media}
      <span
        className={cn(
          "mt-2.5 truncate text-[11.5px] transition duration-150",
          selected ? "font-semibold text-accent-hover" : "font-medium text-ink-soft",
        )}
      >
        {title}
      </span>
      {description ? (
        <span className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-ink-muted">
          {description}
        </span>
      ) : null}
    </label>
  );
}
