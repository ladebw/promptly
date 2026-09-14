import type { FieldOption } from "./types";

export interface VisualStyleOption extends FieldOption {
  /** Which CSS-drawn thumbnail the style selector renders. */
  thumb: "minimal" | "lifestyle" | "bold" | "luxury";
}

export interface PlatformOption extends FieldOption {
  icon: "instagram" | "facebook" | "tiktok" | "youtube" | "linkedin" | "other";
}

export const VISUAL_STYLES: VisualStyleOption[] = [
  { value: "clean-minimal", label: "Clean & minimal", thumb: "minimal" },
  { value: "lifestyle", label: "Lifestyle", thumb: "lifestyle" },
  { value: "bold-vibrant", label: "Bold & vibrant", thumb: "bold" },
  { value: "luxury", label: "Luxury", thumb: "luxury" },
];

export const PLATFORMS: PlatformOption[] = [
  { value: "instagram", label: "Instagram", icon: "instagram" },
  { value: "facebook", label: "Facebook", icon: "facebook" },
  { value: "tiktok", label: "TikTok", icon: "tiktok" },
  { value: "youtube", label: "YouTube", icon: "youtube" },
  { value: "linkedin", label: "LinkedIn", icon: "linkedin" },
  { value: "other", label: "Other", icon: "other" },
];

export const ASPECT_RATIOS: FieldOption[] = [
  { value: "1:1", label: "Square (1:1)" },
  { value: "4:5", label: "Portrait (4:5)" },
  { value: "9:16", label: "Story / Reel (9:16)" },
  { value: "16:9", label: "Landscape (16:9)" },
];

export const TONES: FieldOption[] = [
  { value: "persuasive", label: "Persuasive" },
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "luxury", label: "Luxury" },
  { value: "playful", label: "Playful" },
  { value: "direct", label: "Direct" },
  { value: "educational", label: "Educational" },
];

export const LANGUAGES: FieldOption[] = [
  { value: "english", label: "English" },
  { value: "french", label: "French" },
  { value: "spanish", label: "Spanish" },
  { value: "german", label: "German" },
  { value: "arabic", label: "Arabic" },
  { value: "portuguese", label: "Portuguese" },
];

function labelFor(options: FieldOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? "";
}

export const styleLabel = (value: string) => labelFor(VISUAL_STYLES, value);
export const platformLabel = (value: string) => labelFor(PLATFORMS, value);
export const aspectRatioLabel = (value: string) => labelFor(ASPECT_RATIOS, value);
export const toneLabel = (value: string) => labelFor(TONES, value);
export const languageLabel = (value: string) => labelFor(LANGUAGES, value);

/**
 * Friendly names for the planner's intent labels. The intent type stays open —
 * anything not listed here is shown with its underscores turned into spaces.
 */
const INTENT_LABELS: Record<string, string> = {
  general_chat: "General",
  writing: "Writing",
  marketing: "Marketing & ads",
  image_generation: "Image generation",
  video_generation: "Video generation",
  coding: "Software & code",
  research: "Research",
  business: "Business & strategy",
  education: "Teaching & learning",
  seo: "SEO",
  email: "Email",
  presentation: "Presentations",
  data_analysis: "Data analysis",
};

export function intentLabel(intent: string): string {
  if (!intent) return INTENT_LABELS.general_chat;
  return INTENT_LABELS[intent] ?? intent.replace(/_/g, " ");
}

