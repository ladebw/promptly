"use client";

import { useRouter } from "next/navigation";
import { PlatformSelector } from "@/components/PlatformSelector";
import { SelectInput } from "@/components/SelectInput";
import { SectionLabel, StepHeader } from "@/components/StepHeader";
import { StyleSelector } from "@/components/StyleSelector";
import {
  ASPECT_RATIOS,
  LANGUAGES,
  TONES,
} from "@/lib/wizard/options";
import { useWizard } from "./WizardProvider";
import { WizardNav } from "./WizardNav";

export function StyleStep() {
  const router = useRouter();
  const { data, patch } = useWizard();

  return (
    <>
      <StepHeader
        title="Choose the style and format"
        subtitle="Select how you want the result to look and feel."
      />

      <div className="mt-6 animate-rise space-y-7 sm:mt-8">
        <section>
          <SectionLabel className="mb-3">Visual style</SectionLabel>
          <StyleSelector
            value={data.style}
            onChange={(style) => patch({ style })}
          />
        </section>

        <section>
          <SectionLabel className="mb-3">Platform / format</SectionLabel>
          <PlatformSelector
            value={data.platform}
            onChange={(platform) => patch({ platform })}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <SelectInput
            label="Aspect ratio"
            value={data.aspectRatio}
            onChange={(aspectRatio) => patch({ aspectRatio })}
            options={ASPECT_RATIOS}
          />
          <SelectInput
            label="Tone"
            value={data.tone}
            onChange={(tone) => patch({ tone })}
            options={TONES}
          />
          <SelectInput
            label="Language"
            value={data.language}
            onChange={(language) => patch({ language })}
            options={LANGUAGES}
          />
        </section>
      </div>

      <WizardNav
        backHref="/create/details"
        onNext={() => router.push("/create/review")}
      />
    </>
  );
}
