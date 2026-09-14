/**
 * A stub OpenAI-compatible upstream, used only by tools/ai-check.mjs.
 *
 * It stands in for a real provider so the failure paths (invalid JSON, bad
 * schema, timeout, HTTP error, empty answer) can be exercised honestly: the app
 * under test genuinely calls this over HTTP and genuinely has to cope with what
 * comes back. Nothing here is wired into the application.
 *
 * Behaviour is selected by markers in the user message, so one stub can drive
 * every scenario without restarting anything.
 *
 *   node tools/ai-stub-server.mjs            # port 3210
 *   STUB_PORT=4000 node tools/ai-stub-server.mjs
 */
import { createServer } from "node:http";

const PORT = Number(process.env.STUB_PORT ?? 3210);

/** Every chat request the app made, newest last. */
const captured = [];

const MARKERS = {
  invalidJson: "[[invalid-json]]",
  invalidSchema: "[[invalid-schema]]",
  oversized: "[[oversized]]",
  timeout: "[[timeout]]",
  error: "[[error-500]]",
  empty: "[[empty]]",
  noQuestions: "[[no-questions]]",
  longPrompt: "[[long-prompt]]",
};

function markerIn(text) {
  for (const [name, marker] of Object.entries(MARKERS)) {
    if (text.includes(marker)) return name;
  }
  return null;
}

/** A marketing-shaped plan, used when the request reads like a product ad. */
function marketingPayload() {
  return {
    intent: "marketing",
    summary: "Create a Meta advertising image for a skincare product.",
    known: { contentType: "Meta ad", product: "skincare product" },
    questions: [
      {
        id: "product",
        type: "text",
        label: "What is the product or service?",
        required: true,
        placeholder: "e.g. a natural skincare cream",
      },
      {
        id: "audience",
        type: "text",
        label: "Who is it for?",
        required: true,
        placeholder: "e.g. women 25-40 who care about natural beauty",
      },
      {
        id: "goal",
        type: "single_select",
        label: "What is the main goal of the ad?",
        required: true,
        options: [
          { value: "sales", label: "Sales / conversions" },
          { value: "awareness", label: "Brand awareness" },
          { value: "engagement", label: "Engagement" },
        ],
      },
      {
        id: "benefits",
        type: "textarea",
        label: "Key benefits or features (optional)",
        required: false,
        placeholder: "e.g. hydrating, natural ingredients, glowing skin",
      },
      {
        id: "cta",
        type: "text",
        label: "What should people do next?",
        required: false,
        placeholder: "e.g. Shop now",
      },
    ],
    styleDefaults: { platform: "instagram", aspectRatio: "1:1" },
  };
}

/** Picks the canned plan that fits what the caller actually sent. */
function planFor(user) {
  return /skincare|moisturi|cream|product ad/i.test(user)
    ? marketingPayload()
    : questionPayload();
}

function isQuestionCall(system) {
  return system.includes("question-planning engine");
}

function questionPayload() {
  // What a well-behaved model would return for the long acceptance example.
  return {
    intent: "video_generation",
    summary:
      "Create a cinematic 10-second vertical TikTok video for a burger restaurant aimed at students.",
    known: {
      platform: "TikTok",
      duration: "10 seconds",
      style: "cinematic",
      audience: "students",
      cta: "Order Now",
    },
    questions: [
      {
        id: "key_message",
        type: "text",
        label: "What is the one thing viewers should remember?",
        required: true,
        placeholder: "e.g. open until 2am",
      },
      {
        id: "ending",
        type: "single_select",
        label: "How should the video close?",
        required: true,
        options: [
          { value: "order_now", label: "Full-screen: Order Now" },
          { value: "logo", label: "Just the logo" },
          { value: "location", label: "Address and opening hours" },
        ],
      },
      {
        id: "music",
        type: "boolean",
        label: "Should it have an upbeat soundtrack?",
        required: false,
      },
    ],
    styleDefaults: {
      platform: "tiktok",
      aspectRatio: "9:16",
      style: "luxury",
      tone: "playful",
    },
  };
}

const LONG_PROMPT = [
  "Create a cinematic 10-second vertical video for a burger restaurant, aimed at students looking for a late-night bite.",
  "",
  "Structure it as three shots:",
  "- Opening: a tight macro of the burger being assembled, handheld, warm tungsten light.",
  "- Middle: the restaurant exterior at night, neon sign flickering, students walking in.",
  "- Close: a full-screen end card reading \"Order Now\" over the logo.",
  "",
  "Keep the grade warm and high-contrast, with shallow depth of field and a subtle film grain. Use natural ambient sound under an upbeat track. Deliver at 9:16, 1080x1920, suitable for TikTok.",
  "",
  "Tone: energetic, premium and trustworthy.",
].join("\n");

function completion(content) {
  return {
    id: "stub-completion",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: "stub-model",
    choices: [
      { index: 0, message: { role: "assistant", content }, finish_reason: "stop" },
    ],
    usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
  };
}

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(payload),
  });
  response.end(payload);
}

/** Pulls the collected answers back out of the user message so the canned
 *  prompt behaves like a real model would: it uses what it was given. */
function echoAnswers(user) {
  const block = user.split("Answers the user gave:")[1]?.split("\n\n")[0] ?? "";
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim())
    .filter(Boolean);
}

function generatePayload(user) {
  const answers = echoAnswers(user);
  const prompt = answers.length
    ? `${LONG_PROMPT}\n\nKeep these details intact: ${answers.join("; ")}.`
    : LONG_PROMPT;
  return { prompt, intent: "video_generation", modelHint: null };
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);

  if (request.method === "GET" && url.pathname === "/__captured") {
    sendJson(response, 200, captured);
    return;
  }

  if (request.method === "POST" && url.pathname === "/__reset") {
    captured.length = 0;
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method !== "POST" || !url.pathname.endsWith("/chat/completions")) {
    sendJson(response, 404, { error: { message: "not found" } });
    return;
  }

  let raw = "";
  request.on("data", (chunk) => {
    raw += chunk;
  });

  request.on("end", () => {
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      sendJson(response, 400, { error: { message: "bad request body" } });
      return;
    }

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const system = messages.find((message) => message.role === "system")?.content ?? "";
    const user = messages.find((message) => message.role === "user")?.content ?? "";
    const kind = isQuestionCall(system) ? "questions" : "generate";

    captured.push({
      path: url.pathname,
      kind,
      system,
      user,
      model: body.model,
      maxTokens: body.max_tokens,
      temperature: body.temperature,
      jsonMode: body.response_format?.type ?? null,
      messageRoles: messages.map((message) => message.role),
    });

    const behaviour = markerIn(user);

    if (behaviour === "timeout") {
      // Never answer: the app must time out and fall back on its own.
      return;
    }

    if (behaviour === "error") {
      sendJson(response, 500, { error: { message: "upstream exploded" } });
      return;
    }

    if (behaviour === "empty") {
      sendJson(response, 200, completion(""));
      return;
    }

    if (behaviour === "invalidJson") {
      sendJson(
        response,
        200,
        completion("Sure! Here is the plan you asked for:\n\nnot actually json"),
      );
      return;
    }

    if (behaviour === "invalidSchema") {
      sendJson(
        response,
        200,
        completion(
          JSON.stringify({
            intent: "video_generation",
            summary: "Bad plan",
            known: {},
            questions: [
              { id: "a", type: "colour_picker", label: "Pick a colour" },
              { id: "b", type: "single_select", label: "No options here" },
              { id: "c", type: "text", label: "" },
              { id: "c", type: "text", label: "Duplicate id" },
              { id: "d", type: "text", label: "One" },
              { id: "e", type: "text", label: "Two" },
              { id: "f", type: "text", label: "Three" },
            ],
          }),
        ),
      );
      return;
    }

    if (behaviour === "oversized") {
      sendJson(
        response,
        200,
        completion(
          JSON.stringify({
            intent: "writing",
            summary: "x".repeat(5000),
            known: {},
            questions: [],
          }),
        ),
      );
      return;
    }

    if (kind === "questions") {
      if (behaviour === "noQuestions") {
        sendJson(
          response,
          200,
          completion(
            JSON.stringify({
              intent: "video_generation",
              summary: "Already fully specified.",
              known: { platform: "TikTok" },
              questions: [],
            }),
          ),
        );
        return;
      }
      sendJson(response, 200, completion(JSON.stringify(planFor(user))));
      return;
    }

    const payload = generatePayload(user);
    if (behaviour === "longPrompt") {
      payload.prompt = `${payload.prompt}\n\n${"Extra detail. ".repeat(120)}`;
    }
    sendJson(response, 200, completion(JSON.stringify(payload)));
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[ai-stub] listening on http://127.0.0.1:${PORT}`);
});
