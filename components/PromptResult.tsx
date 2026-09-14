"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { copyText } from "@/lib/clipboard";
import type { GeneratedPrompt } from "@/lib/wizard/prompt";
import { ConfirmDialog } from "./ConfirmDialog";
import { SecondaryButton } from "./SecondaryButton";
import { SparkleMark } from "./SparkleMark";

const AI_TOOLS = [
  {
    name: "ChatGPT",
    initials: "GPT",
    hint: "General purpose chat",
    url: "https://chat.openai.com",
  },
  {
    name: "Claude",
    initials: "CL",
    hint: "Long-form reasoning",
    url: "https://claude.ai",
  },
  {
    name: "Gemini",
    initials: "GE",
    hint: "Google models",
    url: "https://gemini.google.com",
  },
  {
    name: "Midjourney",
    initials: "MJ",
    hint: "Image generation",
    url: "https://www.midjourney.com",
  },
  {
    name: "Perplexity",
    initials: "PP",
    hint: "Research with sources",
    url: "https://www.perplexity.ai",
  },
];

type TabId = "prompt" | "ai";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "prompt", label: "Prompt" },
  { id: "ai", label: "Use with AI" },
];

interface PromptResultProps {
  prompt: GeneratedPrompt;
  onStartOver: () => void;
}

export function PromptResult({ prompt, onStartOver }: PromptResultProps) {
  const [tab, setTab] = useState<TabId>("prompt");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  async function handleCopy() {
    const ok = await copyText(prompt.plainText);
    setCopied(ok);
    setCopyFailed(!ok);
    window.clearTimeout(copyTimer.current);
    if (ok) {
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    }
  }

  function handleCopyAndOpen(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
    void copyText(prompt.plainText).then((ok) => {
      setCopied(ok);
      setCopyFailed(!ok);
      window.clearTimeout(copyTimer.current);
      if (ok) {
        copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
      }
    });
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const index = TABS.findIndex((entry) => entry.id === tab);
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : (index - 1 + TABS.length) % TABS.length;
    setTab(TABS[next].id);
  }

  return (
    <div className="animate-rise">
      <div className="flex flex-col items-center text-center">
        <span className="relative grid h-[92px] w-[92px] place-items-center">
          <span className="animate-halo absolute inset-2 rounded-full border border-accent/25" />
          <SparkleMark size={92} className="animate-breathe" />
        </span>

        <h1 className="mt-5 text-[25px] leading-tight font-bold tracking-[-0.03em] sm:text-[30px]">
          Your prompt is ready!
        </h1>
        <p className="mt-2.5 max-w-[470px] text-[13px] leading-relaxed text-ink-soft">
          Here&rsquo;s your optimized prompt. Copy it and use it with your
          favorite AI tool.
        </p>
      </div>

      <div className="mt-8 overflow-hidden rounded-[20px] border border-line bg-surface-solid shadow-soft sm:mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3.5 py-3 sm:px-5">
          <div
            role="tablist"
            aria-label="Prompt result"
            onKeyDown={handleTabKeyDown}
            className="flex items-center gap-1 rounded-full bg-cream/70 p-1"
          >
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`promptly-tab-${entry.id}`}
                aria-selected={tab === entry.id}
                aria-controls={`promptly-panel-${entry.id}`}
                tabIndex={tab === entry.id ? 0 : -1}
                onClick={() => setTab(entry.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition duration-150",
                  tab === entry.id
                    ? "bg-card text-ink shadow-soft"
                    : "text-ink-muted hover:text-ink-soft",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <SecondaryButton
              size="sm"
              variant="ghost"
              onClick={() => setConfirmOpen(true)}
              iconLeft={<RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />}
            >
              Start over
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              variant="outline"
              onClick={handleCopy}
              ariaLabel="Copy prompt"
              iconLeft={
                copied ? (
                  <Check className="h-3.5 w-3.5 text-accent-hover" strokeWidth={2.6} />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                )
              }
            >
              {copied ? "Copied" : "Copy"}
            </SecondaryButton>
          </div>
        </div>

        {tab === "prompt" ? (
          <div
            role="tabpanel"
            id="promptly-panel-prompt"
            aria-labelledby="promptly-tab-prompt"
            className="px-4 py-5 sm:px-6 sm:py-6"
          >
            <div className="space-y-4">
              {prompt.blocks.map((block, index) =>
                block.type === "paragraph" ? (
                  <p
                    key={index}
                    className="text-[13px] leading-[1.75] text-ink"
                  >
                    {block.text}
                  </p>
                ) : (
                  <ul key={index} className="space-y-2">
                    {block.items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2.5 text-[13px] leading-[1.7] text-ink"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-[8px] h-[5px] w-[5px] shrink-0 rounded-full bg-accent"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ),
              )}
            </div>
          </div>
        ) : (
          <div
            role="tabpanel"
            id="promptly-panel-ai"
            aria-labelledby="promptly-tab-ai"
            className="px-4 py-5 sm:px-6 sm:py-6"
          >
            <p className="text-[12.5px] leading-relaxed text-ink-soft">
              We copy your prompt to the clipboard and open the tool in a new
              tab — paste it into the first message.
            </p>
            <ul className="mt-4 space-y-2.5">
              {AI_TOOLS.map((tool) => (
                <li
                  key={tool.name}
                  className="flex items-center gap-3 rounded-[14px] border border-line bg-card px-3.5 py-3"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-accent-lighter text-[10.5px] font-bold text-accent-hover"
                  >
                    {tool.initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-ink">
                      {tool.name}
                    </span>
                    <span className="block text-[11.5px] text-ink-muted">
                      {tool.hint}
                    </span>
                  </span>
                  <SecondaryButton
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyAndOpen(tool.url)}
                    iconRight={
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                    }
                    ariaLabel={`Copy prompt and open ${tool.name}`}
                  >
                    Copy &amp; open
                  </SecondaryButton>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <SecondaryButton href="/create/review">Back to edit</SecondaryButton>
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "text-[11.5px] transition-opacity duration-150",
            copyFailed ? "text-[#c0573a]" : "text-ink-muted",
            copied || copyFailed ? "opacity-100" : "opacity-0",
          )}
        >
          {copyFailed
            ? "Copying was blocked — select the text manually."
            : "Copied to clipboard ✓"}
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Start over?"
        description="This clears your answers and returns you to the first step. Your current prompt will be gone."
        confirmLabel="Start over"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onStartOver();
        }}
      />
    </div>
  );
}
