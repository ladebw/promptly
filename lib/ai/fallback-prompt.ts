import {
  aspectRatioLabel,
  languageLabel,
  platformLabel,
  styleLabel,
  toneLabel,
} from "../wizard/options";

/**
 * The deterministic prompt composer.
 *
 * Runs when no provider is configured, when the provider fails, or when the
 * model returns something that fails validation — the user must always get a
 * usable prompt. It is pure and dependency-free so it can run on the server and
 * in the browser.
 */

export interface LocalPromptInput {
  idea: string;
  intent: string;
  summary?: string;
  known?: Record<string, string>;
  questionAnswers: Array<{ label: string; answer: string }>;
  style?: string;
  platform?: string;
  aspectRatio?: string;
  tone?: string;
  language?: string;
  targetModel?: string | null;
}

/** One line of direction per intent — guidance, not a rigid template. */
const INTENT_GUIDANCE: Record<string, string[]> = {
  writing: [
    "Open with a specific hook instead of a generic introduction.",
    "Support each point with a concrete example rather than an abstraction.",
    "Close with a takeaway the reader can act on.",
  ],
  email: [
    "State the purpose in the first sentence.",
    "Keep paragraphs short and easy to skim.",
    "End with a clear, specific next step.",
  ],
  marketing: [
    "Lead with the offer and who it is for.",
    "Make the call to action explicit and singular.",
    "Keep the tone consistent from first line to last.",
  ],
  image_generation: [
    "Describe the subject, composition and lighting explicitly.",
    "State the aspect ratio and any text that must appear in the image.",
    "Say what must not appear or change.",
  ],
  video_generation: [
    "Break the video into shots with timing and camera movement.",
    "Describe subject motion, lighting, and any audio or dialogue.",
    "State duration, aspect ratio and where it will be posted.",
  ],
  coding: [
    "State the objective, then the expected behaviour.",
    "Call out edge cases, error handling and inputs to reject.",
    "Finish with acceptance criteria so the result can be verified.",
  ],
  research: [
    "Separate what is well established from what is disputed.",
    "Cite sources for anything presented as fact.",
    "End with a short summary of the evidence and its limits.",
  ],
  data_analysis: [
    "Describe the expected output format precisely.",
    "Note any assumptions made about the data.",
    "Highlight anything that would change the conclusion.",
  ],
  business: [
    "Frame the decision being made before the analysis.",
    "Give the reasoning, not just the recommendation.",
    "Name the main risk and how to test it cheaply.",
  ],
  education: [
    "Build from what the learner already knows.",
    "Use one worked example before asking for practice.",
    "Check understanding with a short question at the end.",
  ],
  seo: [
    "Work the primary keyword into the title and first paragraph naturally.",
    "Structure the piece with descriptive subheadings.",
    "Write for the reader first and the search engine second.",
  ],
  presentation: [
    "One idea per slide, stated as a headline.",
    "Keep supporting detail to a few words per point.",
    "Finish with the decision or action you want.",
  ],
  general_chat: [
    "Be specific rather than general.",
    "Prefer concrete examples over abstract advice.",
    "Keep the answer focused on the stated outcome.",
  ],
};

const GUIDANCE_KEYS = new Set(Object.keys(INTENT_GUIDANCE));

function sentence(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  const capitalised = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
}

function labelOf(
  value: string | undefined,
  lookup: (input: string) => string,
): string {
  if (!value) return "";
  return lookup(value) || value;
}

/**
 * Produces a complete, deterministic prompt from whatever has been collected.
 * Roughly the same shape the model is asked for, so the result screen looks
 * identical either way.
 */
export function composeLocalPrompt(input: LocalPromptInput): string {
  const sections: string[] = [];
  const idea = input.idea.trim().replace(/\s+/g, " ");

  sections.push(sentence(idea || "Complete the task described below"));

  const knownEntries = Object.entries(input.known ?? {}).filter(
    ([, value]) => value.trim().length > 0,
  );
  if (knownEntries.length > 0) {
    sections.push(
      ["Already established:", ...knownEntries.map(([key, value]) => `- ${key}: ${value}`)].join(
        "\n",
      ),
    );
  }

  const answers = input.questionAnswers.filter((entry) => entry.answer.trim().length > 0);
  if (answers.length > 0) {
    sections.push(
      ["Additional detail:", ...answers.map((entry) => `- ${entry.label} ${entry.answer}`)].join(
        "\n",
      ),
    );
  }

  const settings = [
    labelOf(input.platform, platformLabel) && `platform: ${labelOf(input.platform, platformLabel)}`,
    labelOf(input.aspectRatio, aspectRatioLabel) &&
      `aspect ratio: ${labelOf(input.aspectRatio, aspectRatioLabel)}`,
    labelOf(input.style, styleLabel) && `visual style: ${labelOf(input.style, styleLabel)}`,
    labelOf(input.tone, toneLabel) && `tone: ${labelOf(input.tone, toneLabel)}`,
  ].filter(Boolean) as string[];

  if (settings.length > 0) {
    sections.push(["Format and feel:", ...settings.map((entry) => `- ${entry}`)].join("\n"));
  }

  const guidance = INTENT_GUIDANCE[GUIDANCE_KEYS.has(input.intent) ? input.intent : "general_chat"];
  if (guidance.length > 0) {
    sections.push(["What good looks like:", ...guidance.map((line) => `- ${line}`)].join("\n"));
  }

  const language = labelOf(input.language, languageLabel);
  if (language && language !== "English") {
    sections.push(`Write the finished result in ${language}.`);
  }

  if (input.targetModel) {
    sections.push(`Format the result for ${input.targetModel}.`);
  }

  sections.push(
    "Return the finished result directly. Do not describe these instructions, and do not add commentary before or after it.",
  );

  return sections.join("\n\n");
}
