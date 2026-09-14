"use client";

import { usePathname, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { stepIndexFromPath, WIZARD_STEPS } from "@/lib/wizard/steps";

export function ProgressStepper() {
  const pathname = usePathname();
  const router = useRouter();
  const current = stepIndexFromPath(pathname);
  const activeStep =
    WIZARD_STEPS.find((step) => step.index === current) ?? WIZARD_STEPS[0];

  return (
    <nav aria-label="Wizard progress" className="p-panel px-3 py-3 sm:px-5">
      {/* Desktop / tablet: full labelled rail. */}
      <ol className="hidden items-center sm:flex">
        {WIZARD_STEPS.map((step, position) => {
          const isComplete = step.index < current;
          const isCurrent = step.index === current;
          const isUpcoming = step.index > current;
          const isLast = position === WIZARD_STEPS.length - 1;

          return (
            <li
              key={step.id}
              className={cn("flex items-center", !isLast && "flex-1")}
            >
              <button
                type="button"
                onClick={() => router.push(step.href)}
                disabled={isUpcoming}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition duration-150",
                  isUpcoming
                    ? "cursor-default"
                    : "hover:-translate-y-px hover:bg-white/70",
                )}
              >
                <span
                  className={cn(
                    "grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[11.5px] font-semibold transition duration-150",
                    isCurrent &&
                      "bg-accent text-white shadow-[0_7px_15px_-8px_rgba(247,124,64,0.95)]",
                    isComplete && "bg-accent-soft text-accent-hover",
                    isUpcoming && "bg-cream text-ink-muted",
                  )}
                >
                  {isComplete ? (
                    <Check className="h-3 w-3" strokeWidth={3.2} />
                  ) : (
                    step.index
                  )}
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap text-[12.5px] transition duration-150",
                    isCurrent && "font-semibold text-ink",
                    isComplete && "font-medium text-ink-soft",
                    isUpcoming && "text-ink-muted",
                  )}
                >
                  <span className="md:hidden">{step.shortLabel}</span>
                  <span className="hidden md:inline">{step.label}</span>
                </span>
              </button>

              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mx-2 h-px flex-1 rounded-full transition duration-150",
                    isComplete ? "bg-accent/40" : "bg-line-strong/60",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* Mobile: current step plus a segmented bar — no cramped labels. */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-ink">
            {activeStep.label}
          </span>
          <span className="text-[11.5px] text-ink-muted">
            Step {current} of {WIZARD_STEPS.length}
          </span>
        </div>
        <div className="mt-2.5 flex gap-1.5">
          {WIZARD_STEPS.map((step) => (
            <span
              key={step.id}
              aria-hidden="true"
              className={cn(
                "h-[5px] flex-1 rounded-full transition duration-200",
                step.index <= current ? "bg-accent" : "bg-accent-soft",
              )}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
