/**
 * A recording forward proxy for the live evaluation.
 *
 * Sits between the app and the real provider so the evaluation can inspect what
 * actually went over the wire: that the system prompt is the developer-authored
 * constant, that user text never leaks into it, and what the provider really
 * billed. The app points at this and holds only a placeholder key; the real
 * credential lives here.
 *
 *   node tools/ai-recording-proxy.mjs
 *
 * Env:
 *   PROXY_PORT      default 3301
 *   PROXY_UPSTREAM  default https://api.deepseek.com
 *   PROXY_LOG       default reports/live-requests.jsonl
 *   PROXY_KEY_FILE  default .secrets/ai.env   (source of AI_API_KEY)
 *
 *   GET  /__requests   recorded calls as JSON
 *   POST /__reset      clear the recording
 */
import { createServer } from "node:http";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const PORT = Number(process.env.PROXY_PORT ?? 3301);
const UPSTREAM = (process.env.PROXY_UPSTREAM ?? "https://api.deepseek.com").replace(/\/+$/, "");
const LOG_FILE = path.resolve(process.env.PROXY_LOG ?? "reports/live-requests.jsonl");
const KEY_FILE = path.resolve(process.env.PROXY_KEY_FILE ?? ".secrets/ai.env");

/** Reads the upstream credential from an env file so it is never a CLI arg. */
async function loadKey() {
  if (process.env.AI_API_KEY) return process.env.AI_API_KEY;
  try {
    const text = await readFile(KEY_FILE, "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*AI_API_KEY\s*=\s*(.*)$/);
      if (match) return match[1].trim();
    }
  } catch {
    // fall through
  }
  return "";
}

const upstreamKey = await loadKey();
if (!upstreamKey) {
  console.error(`[proxy] no upstream key found (env AI_API_KEY or ${KEY_FILE})`);
  process.exit(1);
}

await mkdir(path.dirname(LOG_FILE), { recursive: true });
await writeFile(LOG_FILE, "");

/** In-memory view of the recording, newest last. */
const recorded = [];

function summarise(body, status, latencyMs, upstreamBody) {
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const system = messages.find((message) => message.role === "system")?.content ?? "";
  const user = messages.find((message) => message.role === "user")?.content ?? "";
  const choice = upstreamBody?.choices?.[0];

  return {
    at: new Date().toISOString(),
    status,
    latencyMs,
    model: body?.model ?? null,
    messageRoles: messages.map((message) => message.role),
    system,
    user,
    maxTokens: body?.max_tokens ?? null,
    temperature: body?.temperature ?? null,
    jsonMode: body?.response_format?.type ?? null,
    reasoningEffort: body?.reasoning_effort ?? null,
    upstreamModel: upstreamBody?.model ?? null,
    finishReason: choice?.finish_reason ?? null,
    contentChars: typeof choice?.message?.content === "string" ? choice.message.content.length : 0,
    reasoningChars:
      typeof choice?.message?.reasoning_content === "string"
        ? choice.message.reasoning_content.length
        : 0,
    usage: upstreamBody?.usage ?? null,
    upstreamError: upstreamBody?.error?.message ?? null,
  };
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);

  if (request.method === "GET" && url.pathname === "/__requests") {
    const payload = JSON.stringify(recorded);
    response.writeHead(200, {
      "content-type": "application/json",
      "content-length": Buffer.byteLength(payload),
    });
    response.end(payload);
    return;
  }

  if (request.method === "POST" && url.pathname === "/__reset") {
    recorded.length = 0;
    response.writeHead(200, { "content-type": "application/json" });
    response.end('{"ok":true}');
    return;
  }

  if (request.method !== "POST") {
    response.writeHead(404, { "content-type": "application/json" });
    response.end('{"error":"not found"}');
    return;
  }

  let raw = "";
  request.on("data", (chunk) => {
    raw += chunk;
  });

  request.on("end", async () => {
    const started = Date.now();
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      response.writeHead(400, { "content-type": "application/json" });
      response.end('{"error":"bad json"}');
      return;
    }

    // Forward to the upstream path, always with the real credential.
    const target = `${UPSTREAM}${url.pathname.replace(/^\/v1/, "")}`;
    try {
      const upstream = await fetch(target, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${upstreamKey}`,
        },
        body: raw,
        signal: AbortSignal.timeout(180_000),
      });

      const text = await upstream.text();
      let upstreamBody = null;
      try {
        upstreamBody = JSON.parse(text);
      } catch {
        upstreamBody = { error: { message: "non-json upstream body" } };
      }

      const entry = summarise(body, upstream.status, Date.now() - started, upstreamBody);
      recorded.push(entry);
      await appendFile(LOG_FILE, `${JSON.stringify(entry)}\n`);

      response.writeHead(upstream.status, { "content-type": "application/json" });
      response.end(text);
    } catch (error) {
      const entry = summarise(body, 0, Date.now() - started, {
        error: { message: String(error?.message ?? error) },
      });
      recorded.push(entry);
      await appendFile(LOG_FILE, `${JSON.stringify(entry)}\n`);
      response.writeHead(502, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: { message: "proxy failure" } }));
    }
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[proxy] listening on http://127.0.0.1:${PORT} -> ${UPSTREAM}`);
  console.log(`[proxy] recording to ${LOG_FILE}`);
});
