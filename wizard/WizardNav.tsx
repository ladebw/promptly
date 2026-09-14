"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SecondaryButton } from "@/components/SecondaryButton";

interface WizardNavProps {
  backHref: string;
  backLabel?: string;
  nextLabel?: string;
  onNext: () => void;
  nextDisabled?: boolean;
  /** Muted line shown above the buttons, e.g. a validation hint. */
  helper?: string;
}

/** Shared Back / Next row that every wizard step renders at the bottom. */
export function WizardNav({
  backHref,
  backLabel = "Back",
  nextLabel = "Next",
  onNext,
  nextDisabled,
  helper,
}: WizardNavProps) {
  return (
    <div className="mt-8 sm:mt-11">
      {helper ? (
        <p className="mb-3 text-[11.5px] text-ink-muted" role="status">
          {helper}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <SecondaryButton
          href={backHref}
          iconLeft={<ArrowLeft className="h-4 w-4" strokeWidth={2} />}
        >
          {backLabel}
        </SecondaryButton>

        <PrimaryButton
          onClick={onNext}
          disabled={nextDisabled}
          className="flex-1 sm:flex-none"
          iconRight={<ArrowRight className="h-4 w-4" strokeWidth={2.3} />}
        >
          {nextLabel}
        </PrimaryButton>
      </div>
    </div>
  );
}
