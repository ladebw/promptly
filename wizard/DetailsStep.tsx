"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StepHeader } from "@/components/StepHeader";
import { missingRequiredFields } from "@/lib/wizard/review";
import { FieldRenderer } from "./FieldRenderer";
import { PlanningBlock } from "./PlanningIndicator";
import { useWizard } from "./WizardProvider";
import { WizardNav } from "./WizardNav";

/**
 * Renders exactly the questions the planner decided were still missing.
 *
 * Nothing here knows what any question is about: the list is data, the controls
 * come from `FieldRenderer`, and a request that was already specific enough
 * produces no questions at all rather than an empty form.
 */
export function DetailsStep() {
  const router = useRouter();
  const { data, fields, ensureQuestions, setAnswer } = useWizard();
  const [showErrors, setShowErrors] = useState(false);

  const idea = data.idea.trim();
  const stale = !data.hasPlan || data.plannedForIdea !== idea;

  useEffect(() => {
    if (!idea) {
      router.replace("/create/goal");
      return;
    }
    if (stale) void ensureQuestions({ idea });
  }, [idea, stale, ensureQuestions, router]);

  if (!idea) return null;

  if (stale) {
    return (
      <PlanningBlock
        title="Understanding your request&hellip;"
        message="Working out what we still need to know before we can write your prompt."
      />
    );
  }

  if (fields.length === 0) {
    return (
      <>
        <StepHeader
          title="Tell us more details"
          subtitle="Answer a few questions so we can create the perfect prompt."
        />
        <div className="mt-6 animate-rise rounded-[18px] border border-line bg-surface-solid px-5 py-4 shadow-soft sm:mt-7">
          <p className="text-[13px] font-medium text-ink">
            You&rsquo;ve already covered everything we need.
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
            Nothing else to answer — continue to choose the style and format.
          </p>
        </div>
        <WizardNav
          backHref="/create/goal"
          onNext={() => router.push("/create/style")}
        />
      </>
    );
  }

  const missing = missingRequiredFields(fields, data.answers);
  const missingIds = new Set(missing.map((field) => field.id));

  function handleNext() {
    if (missing.length > 0) {
      setShowErrors(true);
      return;
    }
    router.push("/create/style");
  }

  return (
    <>
      <StepHeader
        title="Tell us more details"
        subtitle="Answer a few questions so we can create the perfect prompt."
      />

      <div className="mt-6 animate-rise space-y-5 sm:mt-7">
        {fields.map((field) => (
          <FieldRenderer
            key={field.id}
            field={field}
            value={data.answers[field.id]}
            onChange={(value) => setAnswer(field.id, value)}
            error={
              showErrors && missingIds.has(field.id)
                ? "This answer is needed to continue."
                : undefined
            }
          />
        ))}
      </div>

      <WizardNav
        backHref="/create/goal"
        onNext={handleNext}
        helper={
          showErrors && missing.length > 0
            ? "Answer the highlighted questions to continue."
            : undefined
        }
      />
    </>
  );
}
