import { extractFacets, type FacetKey } from "./heuristics";
import type { AiQuestion, QuestionPlan, StyleDefaults } from "./types";
import { LIMITS } from "./validation";

/**
 * The deterministic planner.
 *
 * It runs in three situations: no provider is configured, the provider failed,
 * or the model returned something that did not survive validation. It is also
 * the only planner available in the browser when `/api/questions` itself cannot
 * be reached, so this module must stay free of server-only imports.
 *
 * Each blueprint question is tagged with the facet it fills. Anything the
 * request already covers is filtered out before the question is ever shown,
 * which is what stops Promptly from asking for the platform in a request that
 * already says "TikTok".
 */

interface BlueprintQuestion extends AiQuestion {
  facet?: FacetKey;
}

interface Blueprint {
  title: string;
  questions: BlueprintQuestion[];
}

const BLUEPRINTS: Record<string, Blueprint> = {
  email: {
    title: "Email",
    questions: [
      {
        id: "recipient",
        type: "text",
        label: "Who are you writing to?",
        required: true,
        placeholder: "e.g. my landlord, a new client, the hiring manager",
        facet: "recipient",
      },
      {
        id: "purpose",
        type: "textarea",
        label: "What should the email achieve?",
        required: true,
        placeholder: "e.g. ask them to fix the heating before Friday",
        facet: "goal",
      },
      {
        id: "tone",
        type: "single_select",
        label: "What tone should it strike?",
        required: true,
        facet: "tone",
        options: [
          { value: "professional", label: "Professional" },
          { value: "friendly", label: "Friendly" },
          { value: "polite", label: "Polite but firm" },
          { value: "apologetic", label: "Apologetic" },
          { value: "direct", label: "Short and direct" },
        ],
      },
      {
        id: "must_include",
        type: "textarea",
        label: "Anything that must be mentioned?",
        required: false,
        placeholder: "Dates, reference numbers, previous conversations",
      },
      {
        id: "length",
        type: "single_select",
        label: "How long should it be?",
        required: false,
        facet: "length",
        options: [
          { value: "short", label: "A few sentences" },
          { value: "medium", label: "Three short paragraphs" },
          { value: "long", label: "Detailed" },
        ],
      },
    ],
  },

  writing: {
    title: "Writing",
    questions: [
      {
        id: "topic",
        type: "text",
        label: "What is it about?",
        required: true,
        placeholder: "e.g. why small brands win with slow marketing",
        facet: "topic",
      },
      {
        id: "format",
        type: "single_select",
        label: "What are you writing?",
        required: true,
        facet: "format",
        options: [
          { value: "article", label: "Article or blog post" },
          { value: "newsletter", label: "Newsletter" },
          { value: "social", label: "Social post or thread" },
          { value: "script", label: "Script" },
          { value: "other", label: "Something else" },
        ],
      },
      {
        id: "audience",
        type: "text",
        label: "Who is it for?",
        required: true,
        facet: "audience",
        placeholder: "e.g. founders of early-stage consumer brands",
      },
      {
        id: "goal",
        type: "textarea",
        label: "What should the reader take away?",
        required: false,
        facet: "goal",
        placeholder: "e.g. that slow, consistent marketing beats sporadic campaigns",
      },
      {
        id: "length",
        type: "single_select",
        label: "Roughly how long?",
        required: false,
        facet: "length",
        options: [
          { value: "short", label: "Under 500 words" },
          { value: "medium", label: "500–1,000 words" },
          { value: "long", label: "Over 1,000 words" },
        ],
      },
    ],
  },

  marketing: {
    title: "Marketing",
    questions: [
      {
        id: "product",
        type: "text",
        label: "What are you promoting?",
        required: true,
        facet: "topic",
        placeholder: "e.g. a natural skincare cream",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is it for?",
        required: true,
        facet: "audience",
        placeholder: "e.g. women 25–40 who care about natural beauty",
      },
      {
        id: "goal",
        type: "single_select",
        label: "What should it achieve?",
        required: true,
        facet: "goal",
        options: [
          { value: "sales", label: "Sales / conversions" },
          { value: "awareness", label: "Brand awareness" },
          { value: "engagement", label: "Engagement" },
          { value: "leads", label: "Sign-ups or leads" },
        ],
      },
      {
        id: "benefits",
        type: "textarea",
        label: "What makes it worth choosing?",
        required: false,
        facet: "benefits",
        placeholder: "e.g. hydrating, natural ingredients, suits sensitive skin",
      },
      {
        id: "cta",
        type: "text",
        label: "What should people do next?",
        required: false,
        facet: "cta",
        placeholder: "e.g. Shop now, Book a table, Get the free guide",
      },
    ],
  },

  image_generation: {
    title: "Image",
    questions: [
      {
        id: "subject",
        type: "text",
        label: "What should the image show?",
        required: true,
        facet: "topic",
        placeholder: "e.g. a red sports car on a rain-soaked Tokyo street",
      },
      {
        id: "style",
        type: "single_select",
        label: "What visual style do you want?",
        required: true,
        facet: "style",
        options: [
          { value: "photorealistic", label: "Photorealistic" },
          { value: "cinematic", label: "Cinematic" },
          { value: "minimal", label: "Clean and minimal" },
          { value: "illustration", label: "Illustration" },
          { value: "3d", label: "3D render" },
        ],
      },
      {
        id: "format",
        type: "single_select",
        label: "Where will it be used?",
        required: false,
        facet: "format",
        options: [
          { value: "1:1", label: "Square post (1:1)" },
          { value: "4:5", label: "Portrait post (4:5)" },
          { value: "9:16", label: "Story or reel (9:16)" },
          { value: "16:9", label: "Landscape (16:9)" },
        ],
      },
      {
        id: "must_include",
        type: "textarea",
        label: "Anything that has to appear?",
        required: false,
        placeholder: "Text, logo, colours, or a specific mood",
      },
    ],
  },

  video_generation: {
    title: "Video",
    questions: [
      {
        id: "subject",
        type: "text",
        label: "What is the video about?",
        required: true,
        facet: "topic",
        placeholder: "e.g. a burger restaurant at night",
      },
      {
        id: "audience",
        type: "text",
        label: "Who should it speak to?",
        required: true,
        facet: "audience",
        placeholder: "e.g. students looking for a late-night bite",
      },
      {
        id: "duration",
        type: "single_select",
        label: "How long should it be?",
        required: true,
        facet: "duration",
        options: [
          { value: "10s", label: "About 10 seconds" },
          { value: "20s", label: "About 20 seconds" },
          { value: "30s", label: "About 30 seconds" },
          { value: "60s", label: "About a minute" },
        ],
      },
      {
        id: "platform",
        type: "single_select",
        label: "Where will it be posted?",
        required: true,
        facet: "platform",
        options: [
          { value: "tiktok", label: "TikTok" },
          { value: "instagram", label: "Instagram" },
          { value: "youtube", label: "YouTube" },
          { value: "other", label: "Somewhere else" },
        ],
      },
      {
        id: "cta",
        type: "text",
        label: "How should it end?",
        required: false,
        facet: "cta",
        placeholder: "e.g. on-screen text: Order Now",
      },
    ],
  },

  coding: {
    title: "Code",
    questions: [
      {
        id: "objective",
        type: "textarea",
        label: "What should it do?",
        required: true,
        facet: "topic",
        placeholder: "e.g. accept a PDF upload and return the extracted text",
      },
      {
        id: "stack",
        type: "text",
        label: "Which language or framework?",
        required: false,
        facet: "stack",
        placeholder: "e.g. Python with FastAPI",
      },
      {
        id: "behavior",
        type: "textarea",
        label: "Any specific behaviour or edge cases?",
        required: false,
        placeholder: "e.g. reject files over 10 MB, handle scanned PDFs",
      },
      {
        id: "constraints",
        type: "textarea",
        label: "Constraints to respect?",
        required: false,
        placeholder: "e.g. no new dependencies, must run on serverless",
      },
      {
        id: "deliverable",
        type: "single_select",
        label: "What should come back?",
        required: false,
        options: [
          { value: "code", label: "Just the code" },
          { value: "code_explained", label: "Code with a short explanation" },
          { value: "tests", label: "Code plus tests" },
          { value: "review", label: "A review of my approach" },
        ],
      },
    ],
  },

  research: {
    title: "Research",
    questions: [
      {
        id: "question",
        type: "textarea",
        label: "What do you need to find out?",
        required: true,
        facet: "topic",
        placeholder: "e.g. how competitors price their entry tier",
      },
      {
        id: "scope",
        type: "text",
        label: "Any scope or time frame?",
        required: false,
        placeholder: "e.g. UK market, last two years",
      },
      {
        id: "output",
        type: "single_select",
        label: "How should it be presented?",
        required: false,
        options: [
          { value: "summary", label: "Short summary" },
          { value: "report", label: "Structured report" },
          { value: "table", label: "Comparison table" },
          { value: "bullets", label: "Bullet points" },
        ],
      },
      {
        id: "evidence",
        type: "single_select",
        label: "How much sourcing do you need?",
        required: false,
        options: [
          { value: "sources", label: "Cite sources" },
          { value: "some", label: "A few references" },
          { value: "none", label: "No sourcing needed" },
        ],
      },
    ],
  },

  business: {
    title: "Business",
    questions: [
      {
        id: "objective",
        type: "textarea",
        label: "What decision are you making?",
        required: true,
        facet: "topic",
        placeholder: "e.g. whether to launch a subscription tier",
      },
      {
        id: "context",
        type: "textarea",
        label: "What context should we know?",
        required: false,
        placeholder: "e.g. team size, current revenue, main constraint",
      },
      {
        id: "horizon",
        type: "single_select",
        label: "Over what time frame?",
        required: false,
        options: [
          { value: "quarter", label: "This quarter" },
          { value: "year", label: "This year" },
          { value: "three_year", label: "Three years" },
          { value: "open", label: "Open ended" },
        ],
      },
    ],
  },

  education: {
    title: "Teaching",
    questions: [
      {
        id: "topic",
        type: "text",
        label: "What is the subject?",
        required: true,
        facet: "topic",
        placeholder: "e.g. photosynthesis for 13-year-olds",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is learning?",
        required: true,
        facet: "audience",
        placeholder: "e.g. year 8 science class",
      },
      {
        id: "outcome",
        type: "textarea",
        label: "What should they be able to do afterwards?",
        required: false,
        facet: "goal",
        placeholder: "e.g. explain the process in their own words",
      },
    ],
  },

  seo: {
    title: "SEO",
    questions: [
      {
        id: "topic",
        type: "text",
        label: "What is the page about?",
        required: true,
        facet: "topic",
        placeholder: "e.g. budget meal planning for students",
      },
      {
        id: "keyword",
        type: "text",
        label: "Any keyword you want to target?",
        required: false,
        placeholder: "e.g. cheap student meal plan",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is searching for this?",
        required: false,
        facet: "audience",
        placeholder: "e.g. university students living away from home",
      },
    ],
  },

  presentation: {
    title: "Presentation",
    questions: [
      {
        id: "topic",
        type: "text",
        label: "What is the presentation about?",
        required: true,
        facet: "topic",
        placeholder: "e.g. our Q3 results and next quarter's plan",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is in the room?",
        required: true,
        facet: "audience",
        placeholder: "e.g. the leadership team",
      },
      {
        id: "goal",
        type: "textarea",
        label: "What should they decide or do?",
        required: false,
        facet: "goal",
        placeholder: "e.g. approve the hiring plan",
      },
      {
        id: "length",
        type: "single_select",
        label: "How many slides?",
        required: false,
        facet: "length",
        options: [
          { value: "5", label: "About 5" },
          { value: "10", label: "About 10" },
          { value: "20", label: "20 or more" },
        ],
      },
    ],
  },

  data_analysis: {
    title: "Data",
    questions: [
      {
        id: "dataset",
        type: "textarea",
        label: "What data are you working with?",
        required: true,
        facet: "topic",
        placeholder: "e.g. monthly orders with country and product columns",
      },
      {
        id: "question",
        type: "textarea",
        label: "What do you want to find out?",
        required: true,
        facet: "goal",
        placeholder: "e.g. which markets are growing fastest",
      },
      {
        id: "output",
        type: "single_select",
        label: "How should the result be presented?",
        required: false,
        options: [
          { value: "summary", label: "Written summary" },
          { value: "table", label: "Tables" },
          { value: "chart", label: "Chart suggestions" },
          { value: "code", label: "Reusable code" },
        ],
      },
    ],
  },

  general_chat: {
    title: "Request",
    questions: [
      {
        id: "goal",
        type: "textarea",
        label: "What do you need help with?",
        required: true,
        facet: "topic",
        placeholder: "Describe the outcome you want",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is the result for?",
        required: false,
        facet: "audience",
        placeholder: "e.g. just me, my team, a client",
      },
      {
        id: "format",
        type: "text",
        label: "What form should it take?",
        required: false,
        facet: "format",
        placeholder: "e.g. a short list, a table, a paragraph",
      },
    ],
  },
};

/** Compact restatement used when the model was not available. */
function summarise(idea: string, intent: string): string {
  const collapsed = idea.trim().replace(/\s+/g, " ");
  const clipped =
    collapsed.length > 180 ? `${collapsed.slice(0, 177).trimEnd()}…` : collapsed;
  const label = intent.replace(/_/g, " ");
  return `${clipped} (${label})`;
}

function pickBlueprint(intent: string): Blueprint {
  return BLUEPRINTS[intent] ?? BLUEPRINTS.general_chat;
}

/**
 * Builds a question plan from local rules only.
 * Never throws: this is the last line of defence for the wizard.
 */
export function buildFallbackPlan(rawIdea: string): QuestionPlan {
  const idea = rawIdea.trim();
  const facets = extractFacets(idea);
  const blueprint = pickBlueprint(facets.intent);

  const questions = blueprint.questions
    .filter((question) => !(question.facet && facets.present.has(question.facet)))
    .slice(0, LIMITS.questions)
    .map(({ facet: _facet, ...question }) => question);

  const plan: QuestionPlan = {
    intent: facets.intent,
    summary: summarise(idea, facets.intent),
    known: facets.known,
    questions,
    source: "fallback",
  };

  const styleDefaults: StyleDefaults = facets.styleDefaults;
  if (Object.keys(styleDefaults).length > 0) plan.styleDefaults = styleDefaults;

  return plan;
}

/** Blueprint title, exposed so the details step can label generic intents. */
export function fallbackIntentTitle(intent: string): string {
  return pickBlueprint(intent).title;
}
