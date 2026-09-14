"use client";

import { VISUAL_STYLES } from "@/lib/wizard/options";
import { ChoiceCard } from "./ChoiceCard";
import { StyleThumb } from "./StyleThumb";

export interface StyleSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

export function StyleSelector({ value, onChange }: StyleSelectorProps) {
  return (
    <fieldset>
      <legend className="sr-only">Visual style</legend>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {VISUAL_STYLES.map((style) => (
          <ChoiceCard
            key={style.value}
            name="style"
            value={style.value}
            selected={style.value === value}
            onSelect={onChange}
            title={style.label}
            align="center"
            media={<StyleThumb kind={style.thumb} />}
          />
        ))}
      </div>
    </fieldset>
  );
}
