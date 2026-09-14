"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SecondaryButton } from "@/components/SecondaryButton";
import { StepHeader } from "@/components/StepHeader";
import { TextArea } from "@/components/TextArea";
import { cn } from "@/lib/cn";
import { EXAMPLE_IDEAS } from "@/lib/wizard/examples";
import { PlanningNote } from "./PlanningIndicator";
import { useWizard } from "./WizardProvider";
import { WizardNav } from "./WizardNav";

const IDEA_MAX_LENGTH = 1000;

export function GoalStep() {
  const router = useRouter();
  const { data, setIdea, applyExample, ensureQuestions } = useWizard();
  const [busy, setBusy] = useState(false);
  const isEmpty = data.idea.trim().length === 0;

  /**
   * Next asks the planner what is still missing before moving on. The request
   * is short and the answer is reused, so going back and forth costs nothing.
   */
  async function handleNext() {
    if (busy) return;
    setBusy(true);
    try {
      await ensureQuestions({ idea: data.idea });
      router.push("/create/details");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <StepHeader
        title="What do you want to create?"
        subtitle="Describe your idea in a few words. You can edit this later."
      />

      <div className="mt-6 animate-rise sm:mt-7">
        <TextArea
          label="Your idea"
          hideLabel
          value={data.idea}
          onChange={setIdea}
          placeholder="Create a Meta ad for my skincare product"
          maxLength={IDEA_MAX_LENGTH}
          minHeight={150}
          rows={5}
        />
      </div>

      <div className="mt-6">
        <p className="text-[12.5px] text-ink-soft">
          Need inspiration? Try an example:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_IDEAS.map((example) => {
            const active = data.idea.trim() === example.idea.trim();
            return (
              <button
                key={example.id}
                type="button"
                onClick={() => applyExample(example)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3.5 py-2 text-[12px] transition duration-150 hover:-translate-y-px",
                  active
                    ? "border-accent/70 bg-accent-lighter font-medium text-ink"
                    : "border-line bg-card text-ink-soft hover:border-accent/50 hover:text-ink hover:shadow-soft",
                )}
              >
                {example.label}
              </button>
            );
          })}
        </div>
      </div>

      {busy ? (
        <div className="mt-8 flex items-center justify-between gap-3 sm:mt-11">
          <SecondaryButton href="/">Back</SecondaryButton>
          <PlanningNote>Understanding your request&hellip;</PlanningNote>
        </div>
      ) : (
        <WizardNav
          backHref="/"
          backLabel="Back"
          onNext={handleNext}
          nextDisabled={isEmpty}
          helper={
            isEmpty
              ? "Describe your idea in a few words to continue."
              : undefined
          }
        />
      )}
    </>
  );
}
