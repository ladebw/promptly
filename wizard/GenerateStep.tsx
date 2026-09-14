"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PrimaryButton } from "@/components/PrimaryButton";
import { PromptResult } from "@/components/PromptResult";
import { SparkleMark } from "@/components/SparkleMark";
import { cn } from "@/lib/cn";
import { requestGeneratedPrompt } from "@/lib/ai/client";
import { buildGeneratedPrompt, type GeneratedPrompt } from "@/lib/wizard/prompt";
import { serialiseAnswers } from "@/lib/wizard/review";
import { isBlankAnswer } from "@/lib/wizard/types";
import { useWizard } from "./WizardProvider";

/**
 * Keeps the elegant generating state on screen long enough to read, even when
 * the answer comes back instantly from the local fallback.
 */
const MIN_GENERATION_MS = 900;

const GENERATION_PHASES = [
  "Understanding your goal",
  "Structuring your instructions",
  "Optimising for your selected AI",
] as const;

type Status =
  | { kind: "loading" }
  | { kind: "ready"; prompt: GeneratedPrompt }
  | { kind: "error" };

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

export function GenerateStep() {
  const router = useRouter();
  const { data, fields, resetTo } = useWizard();
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);

  // Landing here with nothing collected (an old bookmark, or after Start over)
  // would produce a meaningless prompt, so send people back to step 1.
  const hasIdea = data.idea.trim().length > 0;
  const hasAnswers = fields.some(
    (field) => !isBlankAnswer(data.answers[field.id]),
  );
  const blank = !hasIdea && !hasAnswers;

  useEffect(() => {
    if (blank) router.replace("/create/goal");
  }, [blank, router]);

  // Single seam for the model call — the route and the client both degrade to
  // the deterministic composer, so this only fails on a genuine bug.
  useEffect(() => {
    if (blank) return;
    let cancelled = false;
    const controller = new AbortController();
    setStatus({ kind: "loading" });
    setProgress(0);

    const request = requestGeneratedPrompt({
      idea: data.idea,
      intent: data.intent || "general_chat",
      summary: data.summary,
      known: data.known,
      questions: data.questions.map((question) => ({
        id: question.id,
        type: question.type,
        label: question.label,
        required: question.required,
        options: question.options,
      })),
      answers: serialiseAnswers(fields, data.answers),
      style: data.style,
      platform: data.platform,
      aspectRatio: data.aspectRatio,
      tone: data.tone,
      language: data.language,
      signal: controller.signal,
    });

    Promise.all([request, delay(MIN_GENERATION_MS, controller.signal)])
      .then(([result]) => {
        if (cancelled) return;
        setStatus({ kind: "ready", prompt: buildGeneratedPrompt(result.prompt) });
      })
      .catch(() => {
        if (cancelled) return;
        setStatus({ kind: "error" });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [data, fields, attempt, blank]);

  // Staggered checklist so the wait reads as progress, not a spinner.
  useEffect(() => {
    if (status.kind !== "loading") return;
    const timers = GENERATION_PHASES.map((_, index) =>
      window.setTimeout(() => setProgress(index + 1), 260 + index * 320),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [status.kind, attempt]);

  if (status.kind === "ready" && !blank) {
    return (
      <PromptResult
        prompt={status.prompt}
        onStartOver={() => {
          resetTo("empty");
          router.push("/create/goal");
        }}
      />
    );
  }

  if (blank) {
    return (
      <p className="py-20 text-center text-[13px] text-ink-soft" role="status">
        Taking you back to the first step&hellip;
      </p>
    );
  }

  if (status.kind === "error") {
    return (
      <div className="animate-rise flex flex-col items-center py-20 text-center">
        <h1 className="text-[24px] font-bold tracking-[-0.03em]">
          Something went wrong
        </h1>
        <p className="mt-2.5 max-w-[420px] text-[13px] leading-relaxed text-ink-soft">
          We couldn&rsquo;t build your prompt just now. Your answers are safe —
          try again or go back and review them.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <PrimaryButton onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </PrimaryButton>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-rise flex flex-col items-center py-14 text-center sm:py-20">
      <span className="relative grid h-[128px] w-[128px] place-items-center">
        <span className="animate-halo absolute inset-2 rounded-full border border-accent/30" />
        <span
          className="animate-halo absolute inset-2 rounded-full border border-accent/20"
          style={{ animationDelay: "1.1s" }}
        />
        <SparkleMark size={104} className="animate-breathe" />
      </span>

      <h1
        className="mt-6 text-[24px] font-bold tracking-[-0.03em] sm:text-[28px]"
        role="status"
      >
        Creating your prompt&hellip;
      </h1>
      <p className="mt-2.5 max-w-[440px] text-[13px] leading-relaxed text-ink-soft">
        We&rsquo;re combining your information and optimizing it for the best
        results.
      </p>

      <ul className="mt-9 space-y-3 text-left">
        {GENERATION_PHASES.map((phase, index) => {
          const done = index < progress;
          return (
            <li
              key={phase}
              className={cn(
                "flex items-center gap-2.5 text-[12.5px] transition duration-300",
                done ? "text-ink" : "text-ink-muted",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition duration-300",
                  done
                    ? "border-accent bg-accent text-white"
                    : "border-line-strong bg-card",
                )}
              >
                {done ? (
                  <Check className="h-[10px] w-[10px]" strokeWidth={3.6} />
                ) : null}
              </span>
              {phase}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
