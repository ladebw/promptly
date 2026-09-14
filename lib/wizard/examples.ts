import { DEFAULT_STYLE_SETTINGS, type WizardData } from "./state";

/**
 * Starter ideas offered on step 1 and on /examples.
 *
 * They only set the idea text and a sensible style/format preset — the
 * questions are always produced by the planner, so an example behaves exactly
 * like something the user typed themselves.
 */
export interface ExampleIdea {
  id: string;
  /** Label used on the "Need inspiration?" pills. */
  label: string;
  /** Text dropped into the goal textarea. */
  idea: string;
  /** Rough category, used only for the label on the examples page. */
  intent: string;
  /** Optional preset for the style and format step. */
  preset?: Partial<
    Pick<WizardData, "style" | "platform" | "aspectRatio" | "tone" | "language">
  >;
}

export const EXAMPLE_IDEAS: ExampleIdea[] = [
  {
    id: "product-ad",
    label: "Product ad",
    idea: "Create an Instagram ad for my handmade ceramic mugs",
    intent: "marketing",
    preset: {
      style: "lifestyle",
      platform: "instagram",
      aspectRatio: "4:5",
      tone: "friendly",
    },
  },
  {
    id: "blog-post",
    label: "Blog post",
    idea: "Write a blog post about slow marketing for small brands",
    intent: "writing",
    preset: { style: "clean-minimal", platform: "other", tone: "educational" },
  },
  {
    id: "logo",
    label: "Logo",
    idea: "Design a warm minimal logo for a neighbourhood bakery",
    intent: "image_generation",
    preset: { style: "clean-minimal", platform: "other", tone: "professional" },
  },
  {
    id: "website-copy",
    label: "Website copy",
    idea: "Write the landing page copy for a budgeting app",
    intent: "marketing",
    preset: { style: "clean-minimal", platform: "other", tone: "friendly" },
  },
  {
    id: "video-script",
    label: "Video script",
    idea: "Write a 20 second video script for a skincare launch",
    intent: "video_generation",
    preset: {
      style: "luxury",
      platform: "tiktok",
      aspectRatio: "9:16",
      tone: "luxury",
    },
  },
  {
    id: "app-idea",
    label: "App idea",
    idea: "Plan the first version of an app for tracking houseplants",
    intent: "business",
    preset: { style: "clean-minimal", platform: "other", tone: "direct" },
  },
];

/**
 * Merges an example into wizard state. Any previous plan is cleared so the
 * questions are always planned for the idea that is actually on screen.
 */
export function exampleToState(
  example: ExampleIdea,
  base?: WizardData,
): WizardData {
  return {
    ...(base ?? {}),
    idea: example.idea,
    intent: "",
    summary: "",
    known: {},
    questions: [],
    hasPlan: false,
    plannedForIdea: "",
    planSource: null,
    answers: {},
    ...DEFAULT_STYLE_SETTINGS,
    ...example.preset,
  } as WizardData;
}
