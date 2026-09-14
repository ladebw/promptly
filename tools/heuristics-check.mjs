/**
 * Offline checks for the local planning heuristics.
 *
 * These run without a model, a server or any dependency: they import the
 * TypeScript module directly using Node's built-in type stripping (Node 23+,
 * or Node 22 with --experimental-strip-types).
 *
 *   node tools/heuristics-check.mjs
 *
 * The heuristics are what the whole product falls back on when the model is
 * unavailable, so "does it notice the user already said TikTok?" is a real
 * correctness question, not a nicety.
 */
import { detectIntent, extractFacets } from "../lib/ai/heuristics.ts";

let passed = 0;
const failures = [];

function check(label, actual, expected) {
  const ok = Array.isArray(expected)
    ? expected.includes(actual)
    : actual === expected;
  if (ok) {
    passed += 1;
  } else {
    failures.push(`${label}\n        expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function checkThat(label, condition) {
  if (condition) passed += 1;
  else failures.push(label);
}

/* -------------------------------------------------------------------------- */
/* Intent detection                                                           */
/* -------------------------------------------------------------------------- */

const INTENT_CASES = [
  ["Write me an email", "email"],
  ["Write a polite email to my landlord asking to fix the broken heater", "email"],
  ["Create a 10 second cinematic TikTok perfume video for women 25-40", "video_generation"],
  ["Make a video for my restaurant", "video_generation"],
  ["Create an image of a red sports car at night in Tokyo, cinematic, 16:9", "image_generation"],
  ["Create a Python FastAPI endpoint that accepts a PDF and extracts the text", "coding"],
  ["Build a landing page", "marketing"],
  ["Create a Meta ad for my skincare product", "marketing"],
  ["Write a blog post about slow marketing for small brands", "writing"],
  ["Put together a slide deck for the leadership team", "presentation"],
  ["Analyse this CSV of monthly orders", "data_analysis"],
  ["Research how competitors price their entry tier", "research"],
];

for (const [idea, expected] of INTENT_CASES) {
  check(`intent: ${idea}`, detectIntent(idea), expected);
}

/* -------------------------------------------------------------------------- */
/* Facet extraction — the part that stops redundant questions                  */
/* -------------------------------------------------------------------------- */

const video = extractFacets(
  "Create a 10 second cinematic TikTok perfume video for women 25-40",
);
check("video duration detected", video.known.duration, "10 second");
check("video platform detected", video.known.platform, "TikTok");
check("video style detected", video.known.style, "cinematic");
check("video audience detected", video.known.audience, "women 25-40");
check("video subject detected", video.known.topic, "perfume");
check("video platform default", video.styleDefaults.platform, "tiktok");

const email = extractFacets(
  "Write a polite email to my landlord asking to fix the broken heater",
);
check("email recipient detected", email.known.recipient, "landlord");
check("email tone detected", email.known.tone, "polite");
check("email purpose detected", email.known.goal, "fix the broken heater");
checkThat(
  "email does not invent a topic from the tone",
  !email.present.has("topic"),
);

const bareEmail = extractFacets("Write me an email");
checkThat("bare email knows nothing yet", bareEmail.present.size === 0);

const image = extractFacets(
  "Create an image of a red sports car at night in Tokyo, cinematic, 16:9",
);
check("image subject detected", image.known.topic, "red sports car at night in Tokyo");
check("image aspect detected", image.known.format, "16:9");
check("image aspect default", image.styleDefaults.aspectRatio, "16:9");

const coding = extractFacets(
  "Create a Python FastAPI endpoint that accepts a PDF and extracts the text",
);
check("coding stack detected", coding.known.stack, "Python, FastAPI");
check("coding objective detected", coding.known.topic, "accepts a PDF and extracts the text");

const everything = extractFacets(
  "Create a cinematic 10 second vertical TikTok video showing my burger restaurant at night, targeted to students, energetic style, end with 'Order Now'",
);
for (const facet of ["platform", "format", "duration", "style", "tone", "audience", "cta", "topic"]) {
  checkThat(`fully specified request covers ${facet}`, everything.present.has(facet));
}

const restaurant = extractFacets("Make a video for my restaurant");
check("restaurant subject detected", restaurant.known.topic, "restaurant");
checkThat("restaurant still needs an audience", !restaurant.present.has("audience"));

/* -------------------------------------------------------------------------- */

for (const failure of failures) console.log(`FAIL  ${failure}`);
console.log(`\n${passed}/${passed + failures.length} heuristic checks passed`);
process.exitCode = failures.length === 0 ? 0 : 1;
