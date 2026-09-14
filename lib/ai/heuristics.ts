import type { StyleDefaults } from "./types";

/**
 * Local language heuristics used by the fallback planner.
 *
 * When a model is configured, the model does this work. When it is not — or
 * when it fails, times out or returns something unusable — these rules keep
 * Promptly from behaving like a fixed form: they work out the intent and, more
 * importantly, what the user has *already* told us, so those questions can be
 * dropped instead of asked again.
 *
 * This is deliberately conservative. A wrong guess here means a missing
 * question, so patterns only fire on reasonably explicit evidence.
 */

export type FacetKey =
  | "topic"
  | "audience"
  | "goal"
  | "platform"
  | "format"
  | "duration"
  | "style"
  | "tone"
  | "language"
  | "cta"
  | "benefits"
  | "stack"
  | "length"
  | "recipient"
  | "sender"
  | "setting";

export interface Facets {
  intent: string;
  /** facet -> the evidence found in the request. */
  known: Record<string, string>;
  /** Which facets are already covered, so questions about them are skipped. */
  present: Set<FacetKey>;
  styleDefaults: StyleDefaults;
}

/* -------------------------------------------------------------------------- */
/* Intent detection                                                           */
/* -------------------------------------------------------------------------- */

interface IntentRule {
  intent: string;
  patterns: Array<[RegExp, number]>;
}

/** Weighted so a distinctive phrase outranks a generic single word. */
const INTENT_RULES: IntentRule[] = [
  {
    intent: "email",
    patterns: [
      [/\b(e-?mails?|inbox|reply to|follow[- ]up (?:e-?mail|note)|cover letter)\b/i, 2],
      [/\b(dear|sincerely|kind regards)\b/i, 1],
    ],
  },
  {
    intent: "video_generation",
    patterns: [
      [/\b(videos?|reels?|tiktok|youtube shorts?|veo|kling|sora|runway)\b/i, 2],
      [/\b(animation|footage|b-?roll|commercial|ad spot|short film|storyboard)\b/i, 2],
      [/\b(camera|shot|scene|timelapse)\b/i, 1],
    ],
  },
  {
    intent: "image_generation",
    patterns: [
      [/\b(image|images|photo|photograph|illustration|poster|thumbnail|artwork|wallpaper|portrait|render|midjourney|seedream|dall-?e|stable diffusion)\b/i, 2],
      [/\b(logos?|icon|banner|cover art)\b/i, 2],
      [/\b(cinematic|photorealistic|watercolou?r|3d render)\b/i, 1],
    ],
  },
  {
    intent: "coding",
    patterns: [
      [/\b(api|endpoint|function|class|script|bug|refactor|unit tests?|regex|algorithm|database schema|migration|cli)\b/i, 2],
      [/\b(python|typescript|javascript|node|react|next\.?js|fastapi|django|flask|express|postgres|sqlite|mongodb|rust|golang|java|kotlin|swift|php|ruby)\b/i, 2],
      [/\b(code|coding|program|develop|implement|debug|deploy)\b/i, 1],
    ],
  },
  {
    intent: "seo",
    patterns: [
      [/\b(seo|search engine optimi[sz]ation|serp|backlinks?|meta description|keyword research|organic traffic|rank(?:ing)? on google)\b/i, 3],
    ],
  },
  {
    intent: "presentation",
    patterns: [
      [/\b(presentation|slide ?deck|slides|pitch deck|keynote|powerpoint|google slides)\b/i, 3],
    ],
  },
  {
    intent: "data_analysis",
    patterns: [
      [/\b(dataset|spreadsheet|csv|pivot|regression|statistical|statistics|dashboard|kpis?|cohort analysis)\b/i, 2],
      [/\b(analy[sz]e|analysis|visuali[sz]e the data|forecast)\b/i, 1],
    ],
  },
  {
    intent: "research",
    patterns: [
      [/\b(research|literature review|sources|citations|due diligence|market study|summarise the evidence)\b/i, 2],
      [/\b(compare|investigate|find out)\b/i, 1],
    ],
  },
  {
    intent: "education",
    patterns: [
      [/\b(lesson plan|curriculum|study guide|course|tutorial|quiz|worksheet|teach|explain like)\b/i, 2],
      [/\b(students?|classroom|pupils)\b/i, 1],
    ],
  },
  {
    intent: "business",
    patterns: [
      [/\b(business plan|go[- ]to[- ]market|roadmap|okrs?|pricing strateg|competitor analysis|revenue model|investor|pitch|market entry|swot)\b/i, 2],
      [/\b(strategy|startup|monetis|monetiz)\b/i, 1],
    ],
  },
  {
    intent: "marketing",
    patterns: [
      [/\b(meta ads?|facebook ads?|google ads?|instagram ads?|ad campaign|advert|ads?)\b/i, 2],
      [/\b(landing page|sales page|funnel|conversion|promo|launch|brand awareness|cta|call to action)\b/i, 2],
      [/\b(marketing|copywriting|social media post|instagram caption|tagline|slogan)\b/i, 1],
    ],
  },
  {
    intent: "writing",
    patterns: [
      [/\b(blog posts?|articles?|essays?|newsletters?|chapters?|short stor(?:y|ies)|screenplay)\b/i, 2],
      [/\b(write|writing|draft|rewrite|proofread|summarise|summarize)\b/i, 1],
    ],
  },
];

export function detectIntent(idea: string): string {
  const scores = new Map<string, number>();

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const [pattern, weight] of rule.patterns) {
      if (pattern.test(idea)) score += weight;
    }
    if (score > 0) scores.set(rule.intent, score);
  }

  if (scores.size === 0) return "general_chat";

  let best = "general_chat";
  let bestScore = 0;
  // INTENT_RULES order is the tie-breaker: more specific intents come first.
  for (const rule of INTENT_RULES) {
    const score = scores.get(rule.intent) ?? 0;
    if (score > bestScore) {
      best = rule.intent;
      bestScore = score;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/* Facet extraction                                                           */
/* -------------------------------------------------------------------------- */

const PLATFORM_PATTERNS: Array<[RegExp, string, string]> = [
  [/\btiktok\b/i, "TikTok", "tiktok"],
  [/\binstagram\b|\big\b|\breels?\b/i, "Instagram", "instagram"],
  [/\bfacebook\b|\bmeta ads?\b|\bmeta\b/i, "Meta", "facebook"],
  [/\byoutube\b|\byt\b|\bshorts\b/i, "YouTube", "youtube"],
  [/\blinkedin\b/i, "LinkedIn", "linkedin"],
  [/\b(pinterest|snapchat|reddit|x\.com|twitter)\b/i, "Social", "other"],
  [/\bnewsletters?\b/i, "Newsletter", "other"],
  [/\bblog\b/i, "Blog", "other"],
  [/\blanding page\b|\bwebsite\b|\bweb page\b/i, "Website", "other"],
  [/\bpodcast\b/i, "Podcast", "other"],
];

const STYLE_PATTERNS: Array<[RegExp, string, string]> = [
  [/\bcinematic\b|\bfilmic\b/i, "cinematic", "luxury"],
  [/\bpremium\b|\bluxur(?:y|ious)\b|\belegant\b|\bhigh[- ]end\b/i, "luxury", "luxury"],
  [/\bminimal(?:ist)?\b|\bclean\b|\bsimple\b/i, "minimal", "clean-minimal"],
  [/\blifestyle\b|\bauthentic\b|\bdocumentary\b|\bcandid\b/i, "lifestyle", "lifestyle"],
  [/\bbold\b|\bvibrant\b|\benergetic\b|\bplayful\b|\bhigh[- ]energy\b|\bneon\b/i, "bold", "bold-vibrant"],
  [/\bretro\b|\bvintage\b|\bnostalgic\b/i, "retro", "lifestyle"],
  [/\bphotorealistic\b|\bhyper[- ]?real\b/i, "photorealistic", "clean-minimal"],
];

const TONE_PATTERNS: Array<[RegExp, string, string]> = [
  [/\bpolite\b|\bcourteous\b|\brespectful\b/i, "polite", "professional"],
  [/\bformal\b|\bprofessional\b|\bbusiness[- ]like\b/i, "professional", "professional"],
  [/\bfriendly\b|\bcasual\b|\bwarm\b|\bconversational\b/i, "friendly", "friendly"],
  [/\bpersuasive\b|\bcompelling\b|\bconvincing\b/i, "persuasive", "persuasive"],
  [/\bplayful\b|\bfunny\b|\bhumor(?:ous)?\b|\benergetic\b|\bupbeat\b/i, "playful", "playful"],
  [/\bdirect\b|\bstraight[- ]talking\b|\bno[- ]nonsense\b/i, "direct", "direct"],
  [/\beducational\b|\binformative\b|\bexplanatory\b/i, "educational", "educational"],
  [/\burgent\b|\bapologetic\b|\bempathetic\b/i, "urgent", "direct"],
  [/\bluxur(?:y|ious)\b|\bpremium\b/i, "luxury", "luxury"],
];

const LANGUAGE_PATTERNS: Array<[RegExp, string, string]> = [
  [/\bin english\b|\benglish\b/i, "English", "english"],
  [/\bin french\b|\bfrench\b|\ben fran[çc]ais\b/i, "French", "french"],
  [/\bin spanish\b|\bspanish\b|\bespa[ñn]ol\b/i, "Spanish", "spanish"],
  [/\bin german\b|\bgerman\b|\bdeutsch\b/i, "German", "german"],
  [/\bin arabic\b|\barabic\b/i, "Arabic", "arabic"],
  [/\bin portuguese\b|\bportuguese\b/i, "Portuguese", "portuguese"],
];

const ASPECT_PATTERNS: Array<[RegExp, string, string]> = [
  [/\b9\s*[:/]\s*16\b|\bvertical\b|\bportrait (?:video|format)\b|\bstory format\b|\breels? format\b/i, "9:16", "9:16"],
  [/\b16\s*[:/]\s*9\b|\blandscape\b|\bhorizontal\b|\bwidescreen\b/i, "16:9", "16:9"],
  [/\b4\s*[:/]\s*5\b/i, "4:5", "4:5"],
  [/\b1\s*[:/]\s*1\b|\bsquare\b/i, "1:1", "1:1"],
];

const DURATION_PATTERN =
  /\b(\d{1,3}(?:\.\d+)?)\s*(?:-|\s)?\s*(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?)\b/i;

/** "for women 25-40", "targeted at students", "audience: busy parents" */
const AUDIENCE_PATTERNS: RegExp[] = [
  /\b(?:target(?:ed|ing)?(?:\s+(?:at|towards?))?|aimed at|audience(?:\s+is)?|speaking to)\s*:?\s*([^.,;]{3,70})/i,
  /\bfor\s+((?:women|men|adults|teens?|teenagers|students?|professionals?|founders?|developers?|designers?|marketers?|teachers?|nurses?|parents?|kids|children|seniors?|renters?|homeowners?|homeowners|millennials|gen\s?z|boomers|busy [a-z]+|young [a-z]+|first[- ]time [a-z]+)[^.,;]{0,50})/i,
];

const GROUP_WORD =
  /\b(women|men|adults|teens?|teenagers|students?|professionals?|founders?|developers?|designers?|marketers?|teachers?|nurses?|parents?|kids|children|seniors?|renters?|homeowners?|millennials)\b/i;

const AGE_RANGE_PATTERN = /\b(\d{1,2}\s*[-–—]\s*\d{1,2})\b/;

const CTA_PATTERNS: RegExp[] = [
  /\bend(?:ing)?\s+(?:with|on)\s*[:\-]?\s*["“'']?([^"”''.,;]{3,60})/i,
  /\b(?:call to action|cta)\s*[:\-]\s*([^.,;]{3,60})/i,
  /\bwith (?:the )?(?:text|words?|caption)\s*["“'']([^"”'']{3,60})["”'']/i,
];

/** Nouns that mark the thing being produced — used to find the subject. */
const CONTENT_NOUN =
  "videos?|reels?|ads?|adverts?|advertisements?|images?|photos?|pictures?|posts?|logos?|emails?|campaigns?|commercials?|animations?|illustrations?|posters?|banners?|articles?|blog posts?|presentations?|landing pages?|websites?|scripts?|captions?";

/** "Create an image of a red sports car" -> "a red sports car" */
const DESCRIBED_SUBJECT_PATTERN =
  /\b(?:image|picture|photo|photograph|illustration|render|logo|poster|drawing|painting|animation|video|reel|ad|advert)\s+(?:of|showing|featuring|with|depicting)\s+(?:a|an|the|my|our)?\s*([^.,;]{3,90})/i;

/** "an endpoint that accepts a PDF" -> "accepts a PDF" */
const BEHAVIOUR_CLAUSE_PATTERN = /\b(?:that|which)\s+([^.;]{5,90})/i;

const SUBJECT_PATTERNS: RegExp[] = [
  DESCRIBED_SUBJECT_PATTERN,
  new RegExp(
    `\\b(?:my|our)\\s+((?:[\\w'-]+\\s+){0,3}(?:product|service|brand|business|compan(?:y|ies)|store|shop|restaurant|caf[eé]|salon|gym|app|website|saas|platform|startup|newsletter|podcast|channel))\\b`,
    "i",
  ),
  new RegExp(`\\b([\\w'-]+(?:\\s+[\\w'-]+){0,2})\\s+(?:${CONTENT_NOUN})\\b`, "i"),
];

/** Words that must never be the start of an extracted subject. */
const SUBJECT_STOPWORDS = new Set([
  "create", "make", "build", "generate", "design", "write", "produce", "give",
  "draft", "develop", "a", "an", "the", "for", "of", "about", "my", "our",
  "with", "and", "to", "in", "on", "short", "quick", "new", "great", "best",
  "high", "good", "some", "professional", "simple", "little", "small",
  "second", "seconds", "minute", "minutes", "ten", "twenty", "thirty", "five",
  "one", "two", "three", "video", "image", "ad", "post",
  // Orientation and framing words describe the format, not the subject.
  "vertical", "horizontal", "portrait", "landscape", "square", "widescreen",
  "ultra", "wide", "close", "closeup",
]);

/** Trailing words that belong to the following clause, not to the recipient. */
const RECIPIENT_TAIL = new Set([
  "asking", "requesting", "to", "about", "and", "that", "which", "who",
  "saying", "telling", "letting", "regarding", "explaining", "confirming",
  "apologising", "apologizing",
]);

const STACK_PATTERN =
  /\b(python|typescript|javascript|node(?:\.js)?|deno|bun|react|next\.?js|vue|svelte|angular|fastapi|django|flask|express|nestjs|rails|laravel|spring|go|golang|rust|java|kotlin|swift|php|ruby|c#|c\+\+|postgres(?:ql)?|mysql|sqlite|mongodb|redis|elasticsearch|docker|kubernetes|aws|gcp|azure|terraform)\b/gi;

const LENGTH_PATTERN = /\b(\d{1,4})\s*(words?|paragraphs?|pages?|sentences?|bullets?)\b/i;

const GOAL_PATTERNS: RegExp[] = [
  /\b(?:goal|objective|aim)\s*(?:is|:)\s*([^.,;]{3,70})/i,
  /\bto\s+((?:increase|drive|boost|grow|sell|promote|launch|announce|generate|get more|improve|reduce|raise|book|fill)\s+[^.,;]{2,50})/i,
];

const RECIPIENT_PATTERN =
  /\bto\s+(?:my|our|the|a|an)\s+([\w'-]+(?:\s+[\w'-]+)?)/i;
const SENDER_PATTERN = /\b(?:from|on behalf of)\s+(?:my|our|the)\s+([\w'-]+(?:\s+[\w'-]+)?)\b/i;

const SETTING_PATTERN =
  /\b(at night|at sunrise|at sunset|in the morning|in the evening|outdoors?|indoors?|in (?:tokyo|paris|london|new york|dubai|berlin|madrid|rome|lisbon|toronto|sydney|singapore|mumbai|dublin|amsterdam))\b/i;

function stripLeadingNoise(phrase: string, platformLabels: string[]): string {
  const noise = new Set(SUBJECT_STOPWORDS);
  for (const label of platformLabels) {
    for (const word of label.toLowerCase().split(/\s+/)) noise.add(word);
  }
  // Descriptors ("cinematic", "polite", "minimal") describe how something
  // should be, not what it is — they must never become the subject.
  for (const [, label] of STYLE_PATTERNS) noise.add(label.toLowerCase());
  for (const [, label] of TONE_PATTERNS) noise.add(label.toLowerCase());

  let words = phrase.trim().split(/\s+/);
  while (words.length > 1 && noise.has(words[0].toLowerCase())) words = words.slice(1);
  while (words.length > 1 && noise.has(words[words.length - 1].toLowerCase())) {
    words = words.slice(0, -1);
  }

  const result = words.join(" ").trim();
  if (!result || result.length < 3) return "";
  if (noise.has(result.toLowerCase())) return "";
  if (/^\d+$/.test(result)) return "";
  return result;
}

function stripTrailingClause(phrase: string): string {
  const words = phrase.trim().split(/\s+/);
  while (words.length > 1 && RECIPIENT_TAIL.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  return words.join(" ").trim();
}

function firstMatch(patterns: Array<[RegExp, string, string]>, text: string) {
  for (const [pattern, label, option] of patterns) {
    const match = text.match(pattern);
    if (match) return { label, option, evidence: match[0].trim() };
  }
  return null;
}

export function extractFacets(rawIdea: string): Facets {
  const idea = rawIdea.trim();
  const intent = detectIntent(idea);
  const known: Record<string, string> = {};
  const present = new Set<FacetKey>();
  const styleDefaults: StyleDefaults = {};

  const record = (facet: FacetKey, evidence: string) => {
    const value = evidence.trim().replace(/\s+/g, " ");
    if (!value) return;
    present.add(facet);
    if (!known[facet]) known[facet] = value;
  };

  /* ---- platform, format ------------------------------------------------ */
  const platform = firstMatch(PLATFORM_PATTERNS, idea);
  if (platform) {
    record("platform", platform.label);
    styleDefaults.platform = platform.option;
  }

  /* ---- aspect ratio ---------------------------------------------------- */
  const aspect = firstMatch(ASPECT_PATTERNS, idea);
  if (aspect) {
    record("format", aspect.label);
    styleDefaults.aspectRatio = aspect.option;
  }

  /* ---- duration -------------------------------------------------------- */
  const duration = idea.match(DURATION_PATTERN);
  if (duration) record("duration", duration[0]);

  /* ---- style ----------------------------------------------------------- */
  const style = firstMatch(STYLE_PATTERNS, idea);
  if (style) {
    record("style", style.label);
    styleDefaults.style = style.option;
  }

  /* ---- tone ------------------------------------------------------------ */
  const tone = firstMatch(TONE_PATTERNS, idea);
  if (tone) {
    record("tone", tone.label);
    styleDefaults.tone = tone.option;
  }

  /* ---- language -------------------------------------------------------- */
  const language = firstMatch(LANGUAGE_PATTERNS, idea);
  if (language) {
    record("language", language.label);
    styleDefaults.language = language.option;
  }

  /* ---- audience -------------------------------------------------------- */
  const groupWord = idea.match(GROUP_WORD);
  const ageRange = idea.match(AGE_RANGE_PATTERN);
  if (groupWord && ageRange) {
    record("audience", `${groupWord[0]} ${ageRange[1]}`);
  } else {
    for (const pattern of AUDIENCE_PATTERNS) {
      const match = idea.match(pattern);
      const captured = match?.[1]?.replace(/^(?:to|at|towards?|for)\s+/i, "").trim();
      if (captured && captured.length >= 3) {
        record("audience", captured);
        break;
      }
    }
    if (!present.has("audience") && groupWord && /\bfor\b|\btarget/i.test(idea)) {
      record("audience", groupWord[0]);
    }
  }

  /* ---- call to action -------------------------------------------------- */
  for (const pattern of CTA_PATTERNS) {
    const match = idea.match(pattern);
    if (match && match[1]) {
      record("cta", match[1]);
      break;
    }
  }

  /* ---- length ---------------------------------------------------------- */
  const length = idea.match(LENGTH_PATTERN);
  if (length) record("length", length[0]);

  /* ---- goal ------------------------------------------------------------ */
  for (const pattern of GOAL_PATTERNS) {
    const match = idea.match(pattern);
    if (match && match[1]) {
      record("goal", match[1]);
      break;
    }
  }
  if (!present.has("goal")) {
    const conversion = idea.match(
      /\b(sales|conversions?|sign[- ]?ups?|awareness|engagement|bookings?|leads?|traffic|retention)\b/i,
    );
    if (conversion) record("goal", conversion[0]);
  }

  /* ---- stack ----------------------------------------------------------- */
  const stack = [...idea.matchAll(STACK_PATTERN)].map((match) => match[0]);
  if (stack.length > 0) {
    record("stack", [...new Set(stack.map((entry) => entry.trim()))].join(", "));
  }

  /* ---- subject / topic ------------------------------------------------- */
  const platformLabels = PLATFORM_PATTERNS.map(([, label]) => label);
  for (const pattern of SUBJECT_PATTERNS) {
    const match = idea.match(pattern);
    if (!match || !match[1]) continue;
    const cleaned = stripLeadingNoise(match[1], platformLabels);
    if (!cleaned) continue;

    record("topic", cleaned);
    if (intent === "coding" || intent === "image_generation" || intent === "video_generation") {
      record("setting", cleaned);
    }
    break;
  }

  if (!present.has("topic")) {
    const about = idea.match(/\b(?:about|on|covering|explaining|regarding)\s+([^.,;]{3,60})/i);
    if (about && about[1]) record("topic", about[1]);
  }

  // "an endpoint that accepts a PDF and extracts the text" describes what the
  // thing must do, which is the objective in a coding or general request.
  if (!present.has("topic") && (intent === "coding" || intent === "general_chat")) {
    const clause = idea.match(BEHAVIOUR_CLAUSE_PATTERN);
    if (clause && clause[1]) record("topic", clause[1]);
  }

  /* ---- setting (image/video scene) ------------------------------------- */
  const setting = idea.match(SETTING_PATTERN);
  if (setting) record("setting", setting[0]);

  /* ---- email participants --------------------------------------------- */
  if (intent === "email") {
    const recipient = idea.match(RECIPIENT_PATTERN);
    if (recipient && recipient[1]) {
      const cleaned = stripTrailingClause(recipient[1]);
      if (cleaned.length >= 3) record("recipient", cleaned);
    }
    const sender = idea.match(SENDER_PATTERN);
    if (sender && sender[1]) record("sender", stripTrailingClause(sender[1]));
  }

  // "asks to fix the broken heater" / "about the broken heater" style purpose
  // statements. Explicit verbs are tried first so a bare "to my landlord" is
  // never mistaken for the purpose.
  if (intent === "email" && !present.has("goal")) {
    const explicit = idea.match(
      /\b(?:asking|requesting|about|regarding|explaining|confirming)\s+([^.,;]{4,70})/i,
    );
    const infinitive = idea.match(
      /\bto\s+(?!my\b|our\b|the\b|a\b|an\b)([^.,;]{4,70})/i,
    );
    const purpose = explicit ?? infinitive;
    if (purpose && purpose[1]) {
      record("goal", purpose[1].replace(/^to\s+/i, ""));
    }
  }

  return { intent, known, present, styleDefaults };
}
