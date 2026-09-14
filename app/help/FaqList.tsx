"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const FAQ = [
  {
    question: "Do I need to know anything about prompt engineering?",
    answer:
      "No. You describe what you want in your own words, and Promptly asks the handful of questions that a good brief needs. The structure is handled for you.",
  },
  {
    question: "What happens to my answers?",
    answer:
      "They stay in your browser while you work through the wizard, so a refresh does not lose your progress. Nothing is sent anywhere in this preview build.",
  },
  {
    question: "Can I go back and change something?",
    answer:
      "Yes. Every step keeps Back and Next, and the review step has an Edit action on each row that jumps straight to the step that owns it.",
  },
  {
    question: "Which AI tools does it work with?",
    answer:
      "The prompt is plain text, so it works anywhere — ChatGPT, Claude, Gemini, Midjourney, Veo and Kling all accept it. The “Use with AI” tab copies it and opens the tool for you.",
  },
  {
    question: "Is the questions step different for other kinds of work?",
    answer:
      "It is. The goal you type is classified, and the questions are generated for that intent — ads, writing, code, images, video or strategy each ask for different things.",
  },
];

export function FaqList() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ul className="mt-8 space-y-2.5">
      {FAQ.map((entry, index) => {
        const isOpen = open === index;
        return (
          <li
            key={entry.question}
            className="overflow-hidden rounded-[18px] border border-line bg-surface-solid shadow-soft"
          >
            <h2>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition duration-150 hover:bg-accent-lighter/40"
              >
                <span className="text-[13px] font-semibold tracking-[-0.01em] text-ink">
                  {entry.question}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200",
                    isOpen && "rotate-180",
                  )}
                  strokeWidth={2}
                />
              </button>
            </h2>
            {isOpen ? (
              <p className="animate-rise px-5 pb-4 text-[12.5px] leading-relaxed text-ink-soft">
                {entry.answer}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
