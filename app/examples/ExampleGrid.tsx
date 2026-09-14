"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { EXAMPLE_IDEAS, type ExampleIdea } from "@/lib/wizard/examples";
import { intentLabel } from "@/lib/wizard/options";
import { useWizard } from "@/wizard/WizardProvider";

export function ExampleGrid() {
  const router = useRouter();
  const { applyExample, data } = useWizard();

  function use(example: ExampleIdea) {
    applyExample(example);
    router.push("/create/details");
  }

  return (
    <ul className="mt-8 grid gap-3.5 sm:grid-cols-2">
      {EXAMPLE_IDEAS.map((example) => {
        const active = data.idea.trim() === example.idea.trim();
        return (
          <li
            key={example.id}
            className="flex flex-col rounded-[20px] border border-line bg-surface-solid p-5 shadow-soft"
          >
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-ink-muted">
              {intentLabel(example.intent)}
            </span>
            <h2 className="mt-2 text-[14.5px] font-bold tracking-[-0.02em]">
              {example.label}
            </h2>
            <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-ink-soft">
              {example.idea}
            </p>
            <button
              type="button"
              onClick={() => use(example)}
              className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full px-3.5 py-2 text-[12px] font-semibold text-accent-hover transition duration-150 hover:-translate-y-px hover:bg-accent-lighter"
            >
              {active ? "Resume this example" : "Use this example"}
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
