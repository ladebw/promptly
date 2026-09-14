"use client";

import { cn } from "@/lib/cn";
import { PLATFORMS } from "@/lib/wizard/options";
import { PLATFORM_GLYPHS } from "./icons";

export interface PlatformSelectorProps {
  value: string;
  onChange: (value: string) => void;
  name?: string;
}

export function PlatformSelector({
  value,
  onChange,
  name = "platform",
}: PlatformSelectorProps) {
  return (
    <fieldset>
      <legend className="sr-only">Platform or format</legend>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {PLATFORMS.map((platform) => {
          const Glyph = PLATFORM_GLYPHS[platform.icon];
          const selected = platform.value === value;

          return (
            <label
              key={platform.value}
              className={cn(
                "p-selectable flex cursor-pointer select-none flex-col items-center gap-2 rounded-[14px] border px-2 py-3 transition duration-150",
                selected
                  ? "border-accent/70 bg-accent-lighter shadow-[0_12px_24px_-20px_rgba(247,124,64,1)]"
                  : "border-line bg-card hover:-translate-y-px hover:border-line-strong hover:shadow-soft",
              )}
            >
              <input
                type="radio"
                name={name}
                value={platform.value}
                checked={selected}
                onChange={() => onChange(platform.value)}
                className="sr-only"
              />
              <span
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-[10px] transition duration-150",
                  selected
                    ? "bg-white/85 text-accent-hover"
                    : "bg-accent-lighter/70 text-ink-muted",
                )}
              >
                <Glyph className="h-[17px] w-[17px]" />
              </span>
              <span
                className={cn(
                  "text-[10.5px] leading-none transition duration-150",
                  selected ? "font-semibold text-ink" : "font-medium text-ink-soft",
                )}
              >
                {platform.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
