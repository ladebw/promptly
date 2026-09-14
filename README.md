# Promptly

Turn a vague idea into a professional, model-ready prompt — one screen at a time.

A five-step wizard (goal → details → style → review → generate) backed by an AI
planning layer that works out what the request already says and asks only for
what is genuinely still missing. Warm cream/peach design system, one theme, no
dark mode.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4** with the design tokens declared in `app/globals.css`
- **lucide-react** for UI icons; platform glyphs are drawn locally in
  `components/icons.tsx`
- No state library — a typed React context plus `localStorage`
- No AI SDK — a `fetch`-based OpenAI-compatible client in `lib/ai/provider.ts`

## Running it

```bash
npm install
cp .env.example .env.local     # optional: add a provider key
npm run dev                    # http://localhost:3000
npm run build && npm start
npm run typecheck
```

If your environment blocks child processes (containers, some sandboxes),
`next build` needs:

```bash
PROMPTLY_IN_PROCESS_BUILD=1 npm run build
```

That keeps the build inside worker threads and skips the `tsc` child process it
would otherwise spawn; `npm run typecheck` stays the source of truth for types.

## Model / provider configuration

Any OpenAI-compatible chat-completions endpoint works. DeepSeek is the reference
configuration:

```bash
AI_BASE_URL=https://api.deepseek.com
AI_API_KEY=sk-...
AI_MODEL=deepseek-v4-flash
AI_REASONING_EFFORT=none      # required — see below
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_BASE_URL` | *(empty)* | API root, **without** `/chat/completions` |
| `AI_API_KEY` | *(empty)* | Server-side only — never `NEXT_PUBLIC_` |
| `AI_MODEL` | *(empty)* | Leave blank and the provider counts as unconfigured |
| `AI_REASONING_EFFORT` | *(empty)* | Sent as `reasoning_effort` when set. **Set to `none` for `deepseek-v4-flash`** |
| `AI_JSON_MODE` | `on` | Sends `response_format: json_object`; `off` for endpoints that reject it |
| `AI_QUESTION_TIMEOUT_MS` | `18000` | Deadline for the planning call |
| `AI_GENERATE_TIMEOUT_MS` | `30000` | Deadline for the prompt-writing call |
| `AI_MAX_TOKENS_QUESTIONS` | `900` | Output ceiling, planning |
| `AI_MAX_TOKENS_GENERATE` | `1200` | Output ceiling, generation |
| `AI_PRICE_*_PER_1M` | published rates | Optional overrides for the cost estimate in `lib/ai/pricing.ts` |

### Why `AI_REASONING_EFFORT=none` matters

`deepseek-v4-flash` runs in **thinking mode** by default. Hidden reasoning tokens
are billed *and* count against `max_tokens`, so with a 900-token ceiling the
model can spend the entire budget thinking and return nothing usable — measured
at 0 bytes of content with 900 reasoning tokens. Every request then silently
falls back and the app looks like it works while never using the model.

`none` was verified to zero out reasoning tokens on this endpoint; so was
`thinking: {type:"disabled"}`. `enable_thinking` and `chat_template_kwargs` are
ignored. The field is only sent when the variable is set, so the provider stays
compatible with endpoints that reject unknown parameters.

A request that exhausts its budget is reported as `reasoning_budget_exhausted`,
which is a configuration problem, not an outage — distinct from
`empty_response`.

Measured on the full evaluation: **0 reasoning tokens across 119 calls**, and
zero planning failures.

Keys stay on the server: `lib/ai/provider.ts` is imported only by the route
handlers, and the built client bundles contain no reference to `AI_API_KEY` or
to either system prompt. A missing or unusable configuration is not an error
state — it selects the local implementation.

## The flow

```
vague request
  → POST /api/questions   (1 model call)
      intent detection + extract what is already known
      → only the genuinely missing questions
  → the user answers
  → POST /api/generate    (1 model call)
      → one optimised, copy-ready prompt
```

Two model calls per session, and none at all when a stage can be answered
locally. `AI_MAX_TOKENS_*` and the per-route deadlines are the cost controls.

### `POST /api/questions`

```jsonc
// request
{ "idea": "Create a Meta ad for my skincare product",
  "targetModel": null, "language": null }

// response  (source is "ai" or "fallback")
{ "intent": "marketing",
  "summary": "Create a Meta advertising image for a skincare product",
  "known": { "product": "skincare product" },
  "questions": [
    { "id": "goal", "type": "single_select", "label": "What should it achieve?",
      "required": true,
      "options": [{ "value": "sales", "label": "Sales / conversions" }] },
    { "id": "audience", "type": "text", "label": "Who is it for?",
      "required": true, "placeholder": "e.g. women 25–40" }
  ],
  "styleDefaults": { "platform": "instagram" } }
```

Supported question types: `text`, `textarea`, `single_select`, `multi_select`,
`boolean`. Nothing else is accepted, and at most five questions are returned.

### `POST /api/generate`

Takes `{ idea, intent, summary, known, questions, answers, style, platform,
aspectRatio, tone, language, targetModel }` and returns
`{ prompt, intent, modelHint, source }`.

## Structure

```
app/api/questions/route.ts    validation, limits, one planning call
app/api/generate/route.ts     validation, limits, one generation call
lib/ai/
  types.ts                    wire types + the provider interface
  provider.ts                 OpenAI-compatible provider, env-driven, no SDK
  questions.ts                planning orchestration + fallback
  generate.ts                 generation orchestration + fallback
  validation.ts               strict validators for all model output
  json.ts                     tolerant JSON extraction from model text
  heuristics.ts               intent detection + "what does the request already say"
  plan.ts                     the deterministic fallback planner
  fallback-prompt.ts          the deterministic prompt composer
  client.ts                   browser -> API calls, with a local fallback
  pricing.ts                  token rates + cost estimation (env-overridable)
  prompts/                    the two system prompts (static, no user text)
  logger.ts, limits.ts        concise logs, input caps, rate-limit seam
lib/wizard/                   wizard state, field types, review helpers
wizard/                       the step screens, wizard context
components/                   presentation only
public/                       static assets — the brand mark lives here
reports/                      live evaluation output
tools/                        dependency-free verification scripts
```

## What keeps it intelligent

**The request is mined before anything is asked.** `lib/ai/heuristics.ts`
extracts facets — platform, duration, aspect ratio, style, tone, audience,
call to action, stack, subject — from the user's own wording. When a model is
configured it does this work from the system prompt; when it is not, the local
planner uses the same facet extraction to *drop* questions the request already
answers. A request saying "cinematic 10 second TikTok video for women 25-40"
never gets asked about duration, platform, style or audience, and a request that
already covers everything produces **zero** questions.

**Questions are data.** `DetailsStep` renders whatever the planner returned
through `FieldRenderer`; `ReviewStep` builds its rows from the same list; the
prompt composer receives the questions and answers. No step knows what any
question is about.

**Every failure degrades, never breaks.** Model output is untrusted input: it
can be truncated, malformed, or steered by whatever the user typed.

| Situation | What happens |
| --- | --- |
| No `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL` | Local planner, `source: "fallback"` |
| Provider unreachable | Local planner |
| Provider 4xx/5xx | Local planner, status logged |
| Deadline exceeded | Local planner, `code=timeout` logged |
| Empty completion | Local planner |
| Prose or fenced JSON instead of JSON | Recovered by `json.ts` |
| Valid JSON, invalid schema | Rejected by `validation.ts`, local planner |
| Oversized or executable content | Rejected by `validation.ts`, local planner |
| `/api/questions` route itself unreachable | The browser falls back locally too |

Validation enforces: intent is a string; `questions` is an array of at most 5;
ids are unique slugs; only the five supported types; non-empty labels; options
(with `value` and `label`) required for select types and forbidden elsewhere;
every string length-capped; control characters and markup/script content
rejected; `styleDefaults` restricted to the app's own option values.

**User text is never instructions.** Both system prompts are static constants.
The idea travels as its own user message, the system prompt states that the user
message is untrusted data, and both prompts instruct the model to ignore any
attempt to change the rules. `tools/ai-check.mjs` asserts that the system prompt
is byte-identical when the user sends "ignore previous instructions", and that
the injected text never appears in it.

## Routes

| Route | Screen |
| --- | --- |
| `/` | Landing — hero, three feature cards, CTA |
| `/create` | Redirects to `/create/goal` |
| `/create/goal` | Step 1 — the request; Next plans the questions |
| `/create/details` | Step 2 — the generated questions (possibly none) |
| `/create/style` | Step 3 — visual style, platform, aspect, tone, language |
| `/create/review` | Step 4 — goal, every question and answer, per-row Edit |
| `/create/generate` | Step 5 — generating state, then the final prompt |
| `/create/result` | Alias that redirects to `/create/generate` |
| `/examples`, `/pricing`, `/help` | Supporting pages |
| `POST /api/questions` | Plan the missing questions |
| `POST /api/generate` | Write the final prompt |

## Verification

Four dependency-free scripts. `check:heuristics` runs offline; the rest drive the
app over HTTP.

```bash
# 1. Local planning heuristics — no server, no key (Node 23+/24 for TS stripping)
npm run check:heuristics

# 2. Contract, product rules, validation, injection, /api/generate
npm run build && npm start -- --port 3100
APP_URL=http://127.0.0.1:3100 npm run check:ai

# 3. Provider failure paths + security assertions, against the stub upstream
npm run stub:ai                                        # terminal A
AI_BASE_URL=http://127.0.0.1:3210/v1 AI_API_KEY=stub \
  AI_MODEL=stub-model AI_QUESTION_TIMEOUT_MS=2500 \
  npm start -- --port 3200                             # terminal B
APP_URL=http://127.0.0.1:3200 STUB_URL=http://127.0.0.1:3210 npm run check:ai
```

`tools/ai-stub-server.mjs` is a controllable OpenAI-compatible upstream used
only by the checks. It selects behaviour from markers in the user message
(`[[invalid-json]]`, `[[invalid-schema]]`, `[[timeout]]`, `[[error-500]]`,
`[[empty]]`, `[[no-questions]]`), so the failure paths are exercised over real
HTTP rather than mocked inside the app.

### Visual check

```bash
chrome --headless=new --remote-debugging-port=9222 \
       --user-data-dir=.chrome-profile about:blank
APP_URL=http://127.0.0.1:3100 npm run check:visual
```

Walks the whole flow at 1440×900 and 390×844, asserts interactions, checks for
horizontal overflow, captures screenshots into `.visual/`, and fails on console
errors. Add `SLOW_PLANNER=1` against the stub server to hold the loading state
on screen long enough to verify it.

### Live model evaluation

`tools/live-ai-eval.mjs` scores a real model against 32 diverse requests on both
rubrics, compares every case against the deterministic fallback, runs a
repeatability study, measures latency, tokens and cost, and probes prompt
injection. `tools/ai-recording-proxy.mjs` sits in front of the real provider so
the run can also assert that the system prompt is byte-identical on every call
and never contains user text.

```bash
npm run build
npm run proxy:ai                                       # :3301, holds the credential
AI_BASE_URL=http://127.0.0.1:3301/v1 AI_API_KEY=proxy-managed \
  AI_MODEL=deepseek-v4-flash AI_REASONING_EFFORT=none \
  npm start -- --port 3300                             # terminal B
npm start -- --port 3100                               # terminal C, unconfigured
APP_URL=http://127.0.0.1:3300 FALLBACK_URL=http://127.0.0.1:3100 \
  PROXY_URL=http://127.0.0.1:3301 npm run eval:live
```

Writes `reports/live-ai-results.md` (data) and `reports/live-ai-raw.json` (every
prompt, answer and token count). With no credentials the suite exits `2` and
records that it was skipped — it never fabricates a result.

**Results** are written up in [`reports/live-ai-evaluation.md`](reports/live-ai-evaluation.md).
Headline: 32 cases, 0 structured-output failures, question quality 28.9/30,
generated-prompt quality 46.7/50 against the fallback's 44.2/50
(model 21 · tie 10 · fallback 1), $0.000254 and 4.9 s per session.

## Known limitations

- Generation quality is scored by **automated heuristics**, not human review.
  `removesAmbiguity` and `taskAdapted` are the weakest of the ten criteria and
  lean on keyword patterns; treat them as indicative.
- Question-set wording varies between identical runs (topic similarity 0.52,
  wording similarity 0.33 across 5 repeats). Intent is 100 % stable and
  question-count variance is low, but the phrasing is not deterministic.
- Research is the weakest category (44.3/50, no win against the fallback) and
  coding prompts are competent rather than excellent.
- Rate limiting is a documented seam (`lib/ai/limits.ts`), not an implementation:
  a single-instance bucket still needs to be added before public traffic.
- `targetModel` is plumbed end to end but there is no model selector UI yet.
- Latency is untuned at ~4.9 s per session, roughly 45 % of it question planning.
