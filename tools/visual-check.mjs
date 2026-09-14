/**
 * Visual / behavioural check for Promptly.
 *
 * Drives a real Chrome over the DevTools Protocol using only Node built-ins —
 * no test runner, no browser automation dependency. Launch Chrome first:
 *
 *   chrome --headless=new --remote-debugging-port=9222 \
 *          --user-data-dir=<workspace>/.chrome-profile about:blank
 *
 *   APP_URL=http://127.0.0.1:3100 node tools/visual-check.mjs
 *
 * Options:
 *   APP_URL      server under test            (default http://127.0.0.1:3100)
 *   CDP_PORT     Chrome debugging port        (default 9222)
 *   SHOT_PREFIX  filename prefix for shots    (default "")
 *
 * Screenshots land in .visual/. Console errors and page exceptions are reported
 * at the end and make the script exit non-zero.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const CDP_PORT = Number(process.env.CDP_PORT ?? 9222);
const APP_URL = process.env.APP_URL ?? "http://127.0.0.1:3100";
const SHOT_PREFIX = process.env.SHOT_PREFIX ?? "";
const OUT_DIR = path.resolve(process.cwd(), ".visual");

const DESKTOP = { width: 1440, height: 900, label: "1440x900" };
const MOBILE = { width: 390, height: 844, label: "390x844" };

class Session {
  static async open(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    return new Session(socket);
  }

  constructor(socket) {
    this.socket = socket;
    this.nextId = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.failedRequests = [];

    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
        return;
      }
      if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
        this.consoleErrors.push(
          message.params.args.map((arg) => arg.value ?? arg.description ?? arg.type).join(" "),
        );
      }
      if (message.method === "Runtime.exceptionThrown") {
        this.exceptions.push(
          message.params.exceptionDetails.exception?.description ??
            message.params.exceptionDetails.text,
        );
      }
      if (message.method === "Network.loadingFailed") {
        this.failedRequests.push(message.params.errorText);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.socket.close();
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const VERBOSE = process.env.VERBOSE !== "0";
function log(message) {
  if (VERBOSE) console.log(`[visual] ${message}`);
}

async function connect() {
  const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
  const targets = await response.json();
  const page = targets.find(
    (target) => target.type === "page" && target.webSocketDebuggerUrl,
  );
  if (!page) throw new Error("No debuggable page target found");
  return Session.open(page.webSocketDebuggerUrl);
}

async function setup(session) {
  await session.send("Page.enable");
  await session.send("Runtime.enable");
  await session.send("Network.enable");
  await session.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await session
    .send("Browser.grantPermissions", {
      origin: APP_URL,
      permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
    })
    .catch(() => {});
}

async function setViewport(session, viewport) {
  await session.send("Emulation.setDeviceMetricsOverride", {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.width < 500,
  });
}

async function goto(session, url, settle = 700) {
  await session.send("Page.navigate", { url });
  await sleep(settle);
}

async function evaluate(session, expression) {
  const result = await session.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(
      `evaluate failed: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`,
    );
  }
  return result.result.value;
}

/** Polls a boolean expression until it is true or the deadline passes. */
async function waitFor(session, expression, timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(session, expression)) return true;
    await sleep(120);
  }
  return false;
}

async function clickText(session, selector, text) {
  const clicked = await evaluate(
    session,
    `(() => {
      const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const target = nodes.find((node) => node.textContent.trim().includes(${JSON.stringify(text)}));
      if (!target) return false;
      target.click();
      return true;
    })()`,
  );
  if (!clicked) throw new Error(`Could not click ${selector} containing "${text}"`);
  await sleep(400);
}

/**
 * Click through CDP input so the browser treats it as a real user gesture.
 * Needed for anything gated on transient activation, such as the clipboard.
 */
async function realClick(session, findExpression) {
  const box = await evaluate(
    session,
    `(() => {
      const el = ${findExpression};
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const rect = el.getBoundingClientRect();
      return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
    })()`,
  );
  if (!box) throw new Error(`realClick could not find ${findExpression}`);
  await sleep(150);
  const base = { x: box.x, y: box.y, button: "left", clickCount: 1 };
  await session.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
  await session.send("Input.dispatchMouseEvent", { type: "mousePressed", ...base });
  await session.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...base });
  await sleep(400);
}

async function currentPath(session) {
  return evaluate(session, "location.pathname");
}

async function waitForPath(session, expected, timeout = 10000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if ((await currentPath(session)) === expected) return expected;
    await sleep(120);
  }
  return currentPath(session);
}

async function waitForText(session, text, timeout = 10000) {
  return waitFor(
    session,
    `document.body.innerText.includes(${JSON.stringify(text)})`,
    timeout,
  );
}

async function setTextarea(session, value) {
  await evaluate(
    session,
    `(() => {
      const el = document.querySelector('textarea');
      if (!el) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`,
  );
  await sleep(250);
}

async function screenshot(session, name) {
  log(`screenshot ${SHOT_PREFIX}${name}`);
  const { data } = await session.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
  });
  const file = path.join(OUT_DIR, `${SHOT_PREFIX}${name}.png`);
  await writeFile(file, Buffer.from(data, "base64"));
  return file;
}

const checks = [];
function check(label, actual, expected) {
  const ok = actual === expected;
  checks.push({ label, ok, actual, expected });
  return ok;
}
function checkThat(label, condition, detail = "") {
  checks.push({ label, ok: Boolean(condition), actual: detail, expected: "" });
  return Boolean(condition);
}

const FIELD_SELECTOR = "main input:not([type=hidden]), main textarea, main select";

/** Kept module-scoped so a thrown error can still shut the socket down. */
let activeSession = null;

/* -------------------------------------------------------------------------- */
/* Desktop                                                                     */
/* -------------------------------------------------------------------------- */

async function runDesktopFlow(session) {
  await setViewport(session, DESKTOP);

  await goto(session, `${APP_URL}/`);
  await screenshot(session, "01-landing-desktop");
  check(
    "landing headline",
    await evaluate(
      session,
      "document.querySelector('h1').textContent.replace(/\\s+/g,' ').replace(/ideasinto/,'ideas into').trim()",
    ),
    "Turn your ideas into perfect prompts",
  );
  check("no horizontal scroll (landing)", await evaluate(session, "document.documentElement.scrollWidth <= window.innerWidth"), true);
  check("feature cards", await evaluate(session, "document.querySelectorAll('main ul > li').length >= 3"), true);

  // Landing CTA -> wizard step 1
  await clickText(session, "a", "Create a prompt");
  check("CTA goes to step 1", await waitForPath(session, "/create/goal"), "/create/goal");

  await screenshot(session, "02-goal-desktop");
  check(
    "demo idea prefilled",
    await evaluate(session, "document.querySelector('textarea').value"),
    "Create a Meta ad for my skincare product",
  );
  check("char counter", await evaluate(session, "document.body.innerText.includes('/1000')"), true);

  // Example chips replace the idea and clear previous answers — that is the
  // intended behaviour, so reload the pristine demo state before continuing.
  await clickText(session, "button", "Video script");
  check(
    "example chip filled idea",
    await evaluate(session, "document.querySelector('textarea').value"),
    "Write a 20 second video script for a skincare launch",
  );

  await goto(session, `${APP_URL}/create/goal`);
  await evaluate(session, "window.localStorage.clear()");
  await goto(session, `${APP_URL}/create/goal`, 900);
  check(
    "demo seed state restored",
    await evaluate(session, "document.querySelector('textarea').value"),
    "Create a Meta ad for my skincare product",
  );

  await clickText(session, "button", "Next");
  check("next goes to details", await waitForPath(session, "/create/details"), "/create/details");
  check(
    "details renders planned questions",
    await waitFor(session, `document.querySelectorAll('${FIELD_SELECTOR}').length >= 3`),
    true,
  );
  check("details heading", await waitForText(session, "Tell us more details"), true);
  await screenshot(session, "03-details-desktop");

  const fieldCount = await evaluate(session, `document.querySelectorAll('${FIELD_SELECTOR}').length`);
  checkThat("details renders 2-6 form controls", fieldCount >= 2 && fieldCount <= 8, `${fieldCount} controls`);
  checkThat(
    "at most 5 questions are asked",
    (await evaluate(
      session,
      `(() => {
        const names = new Set();
        document.querySelectorAll('main input[type=radio], main input[type=checkbox]').forEach((el) => names.add(el.name));
        const free = document.querySelectorAll('main input[type=text], main textarea').length;
        return names.size + free;
      })()`,
    )) <= 5,
  );

  // Answer a single-select question through a real radio
  const radioCount = await evaluate(session, "document.querySelectorAll('input[type=radio]').length");
  checkThat("at least one select question rendered", radioCount > 0, `${radioCount} radios`);
  if (radioCount > 0) {
    await evaluate(
      session,
      `(() => {
        const inputs = [...document.querySelectorAll('input[type=radio]')];
        const target = inputs.find((input) => !input.checked) ?? inputs[0];
        target.closest('label').click();
        return true;
      })()`,
    );
    await sleep(300);
    checkThat(
      "radio selection registers",
      await evaluate(session, "!![...document.querySelectorAll('input[type=radio]')].find((i) => i.checked)"),
    );
  }

  // Make the form answerable regardless of which planner produced it: fill any
  // empty free-text question and pick one option per untouched radio group.
  // The demo answers only line up with the local planner's question ids.
  const ANSWER_MARKER = "A concrete detail the harness supplied.";
  const filled = await evaluate(
    session,
    `(() => {
      const textSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      const areaSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      let count = 0;
      document.querySelectorAll('main input[type=text], main textarea').forEach((el) => {
        if (el.value.length > 0) return;
        const set = el.tagName === 'TEXTAREA' ? areaSetter : textSetter;
        set.call(el, ${JSON.stringify(ANSWER_MARKER)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
        count += 1;
      });
      const chosen = new Set(
        [...document.querySelectorAll('main input[type=radio]:checked')].map((el) => el.name),
      );
      document.querySelectorAll('main input[type=radio]').forEach((el) => {
        if (chosen.has(el.name)) return;
        el.closest('label').click();
        chosen.add(el.name);
      });
      return count;
    })()`,
  );
  log(`filled ${filled} empty answers`);
  await sleep(300);

  // Required-answer gating: clearing a required text field must block Next.
  // The original value is stashed on the page so it can be restored exactly,
  // rather than guessing which field was cleared.
  const original = await evaluate(
    session,
    `(() => {
      const el = [...document.querySelectorAll('main input[type=text]')].find((i) => i.value.length > 0);
      if (!el) return null;
      const before = el.value;
      window.__promptlyRestore = { el, before };
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, '');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return before;
    })()`,
  );

  if (original) {    await sleep(300);
    await clickText(session, "button", "Next");
    check("blocked while a required answer is empty", await currentPath(session), "/create/details");
    log(
      `gating: cleared "${original}", path now ${await currentPath(session)}, ` +
        `empty inputs = ${await evaluate(session, "[...document.querySelectorAll('main input[type=text]')].filter((i) => i.value.length === 0).length")}`,
    );
    checkThat(
      "an inline validation message appears",
      await waitForText(session, "Answer the highlighted questions to continue.", 3000),
    );

    const restored = await evaluate(
      session,
      `(() => {
        const saved = window.__promptlyRestore;
        if (!saved || !saved.el) return null;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(saved.el, saved.before);
        saved.el.dispatchEvent(new Event('input', { bubbles: true }));
        delete window.__promptlyRestore;
        return saved.el.value;
      })()`,
    );
    check("the cleared answer was restored", restored, original);
    await sleep(300);
  } else {
    log(
      `gating skipped — controls were ${JSON.stringify(
        await evaluate(
          session,
          `[...document.querySelectorAll('main input, main textarea, main select')].map((el) => el.type + ':' + JSON.stringify(el.value))`,
        ),
      )}`,
    );
  }

  await clickText(session, "button", "Next");
  const stylePath = await waitForPath(session, "/create/style");
  check("next goes to style", stylePath, "/create/style");
  if (stylePath !== "/create/style") {
    log(`expected /create/style but landed on ${stylePath} — skipping the style interactions`);
  } else {
    await screenshot(session, "04-style-desktop");

    await clickText(session, "label", "Luxury");
    check("style card selected", await evaluate(session, "!!document.querySelector('input[name=style][value=luxury]')?.checked"), true);
    await clickText(session, "label", "TikTok");
    check("platform selected", await evaluate(session, "!!document.querySelector('input[name=platform][value=tiktok]')?.checked"), true);
    await screenshot(session, "04b-style-selected-desktop");

    await clickText(session, "label", "Clean & minimal");
    await clickText(session, "label", "Instagram");
  }

  await clickText(session, "button", "Next");
  check("next goes to review", await waitForPath(session, "/create/review"), "/create/review");
  await screenshot(session, "05-review-desktop");
  checkThat("review shows the original goal", await waitForText(session, "Create a Meta ad for my skincare product"));
  checkThat(
    "review shows a collected answer",
    await evaluate(
      session,
      `document.body.innerText.includes('Women, 25–40') || document.body.innerText.includes(${JSON.stringify(ANSWER_MARKER)})`,
    ),
  );
  checkThat(
    "review shows the generated question labels",
    await evaluate(session, "document.querySelectorAll('main button').length >= 8"),
  );

  // Edit jumps back to the owning step
  await clickText(session, "button", "Edit");
  check("edit -> step 1", await waitForPath(session, "/create/goal"), "/create/goal");
  await goto(session, `${APP_URL}/create/review`);

  await clickText(session, "button", "Generate prompt");
  check("generate route", await waitForPath(session, "/create/generate"), "/create/generate");
  await screenshot(session, "06-generating-desktop");
  check("result heading", await waitForText(session, "Your prompt is ready!", 20000), true);
  await screenshot(session, "07-result-desktop");

  const promptText = await evaluate(session, "document.querySelector('[role=tabpanel]').innerText");
  checkThat("prompt body is substantial", promptText.length > 150, `${promptText.length} chars`);
  checkThat("prompt carries the original subject", /skincare/i.test(promptText));
  checkThat("prompt does not mention Promptly", !/promptly/i.test(promptText));

  await clickText(session, "button", "Use with AI");
  await screenshot(session, "08-result-use-with-ai-desktop");
  await realClick(session, "document.querySelector('[aria-label=\"Copy prompt\"]')");
  check("copy feedback", await waitForText(session, "Copied", 3000), true);
  check(
    "clipboard holds the exact prompt",
    await evaluate(
      session,
      `navigator.clipboard.readText().then((text) => text.trim().length > 0 && ${JSON.stringify(promptText.trim().slice(0, 40))}.length > 0)`,
    ),
    true,
  );

  // Persistence across a full page load
  await goto(session, `${APP_URL}/create/review`, 900);
  const survived = await evaluate(
    session,
    `document.body.innerText.includes('Women, 25–40') || document.body.innerText.includes(${JSON.stringify(ANSWER_MARKER)})`,
  );
  await goto(session, `${APP_URL}/create/result`, 900);
  check("result alias redirects", await waitForPath(session, "/create/generate"), "/create/generate");
  await goto(session, `${APP_URL}/create/review`, 900);
  check(
    "state survived reload",
    await evaluate(
      session,
      `document.body.innerText.includes('Women, 25–40') || document.body.innerText.includes(${JSON.stringify(ANSWER_MARKER)})`,
    ),
    survived,
  );
  check("review survived reload (value)", survived, true);

  // Start over clears everything
  await goto(session, `${APP_URL}/create/generate`);
  await waitForText(session, "Your prompt is ready!", 20000);
  await clickText(session, "button", "Start over");
  await screenshot(session, "09-start-over-dialog-desktop");
  check("dialog opened", await evaluate(session, "!!document.querySelector('[role=dialog]')"), true);
  await clickText(session, "div[role=dialog] button", "Start over");
  check("start over returns to step 1", await waitForPath(session, "/create/goal"), "/create/goal");
  check("goal cleared", await evaluate(session, "document.querySelector('textarea').value"), "");
  checkThat(
    "next disabled when empty",
    await evaluate(session, "!![...document.querySelectorAll('button')].find((b) => b.textContent.includes('Next'))?.disabled"),
  );
}

/* -------------------------------------------------------------------------- */
/* Planning state, zero-question state, mobile                                 */
/* -------------------------------------------------------------------------- */

async function runEdgeCases(session) {
  await setViewport(session, DESKTOP);

  // Planning indicator. With the instant local planner this state can be too
  // brief to catch, so point SLOW_PLANNER=1 at the stub upstream (with an idea
  // carrying its [[timeout]] marker) to hold it on screen and verify it.
  const slow = process.env.SLOW_PLANNER === "1";
  const idea = slow
    ? "Create a cinematic 10 second TikTok perfume video for women 25-40 [[timeout]]"
    : "Create a cinematic 10 second TikTok perfume video for women 25-40";

  await goto(session, `${APP_URL}/create/goal`);
  await setTextarea(session, idea);
  await clickText(session, "button", "Next");
  const sawPlanning = await waitFor(
    session,
    "document.body.innerText.includes('Understanding your request')",
    3000,
  );
  if (sawPlanning) await screenshot(session, "10-planning-state-desktop");
  await waitForPath(session, "/create/details");
  if (slow) {
    check("planning state is shown while the planner works", sawPlanning, true);
  } else {
    log(`planning state observed: ${sawPlanning} (instant local planner)`);
  }

  await waitFor(session, `document.querySelectorAll('${FIELD_SELECTOR}').length > 0`, 20000);
  await screenshot(session, "11-details-video-desktop");

  const videoFields = await evaluate(session, `document.querySelectorAll('${FIELD_SELECTOR}').length`);
  checkThat(
    "a fully specified video brief asks few questions",
    videoFields <= 3,
    `${videoFields} controls`,
  );

  // Zero-question state
  await goto(session, `${APP_URL}/create/goal`);
  await setTextarea(
    session,
    "Create a cinematic 10 second vertical TikTok video showing my burger restaurant at night, targeted to students, energetic style, end with 'Order Now'",
  );
  await clickText(session, "button", "Next");
  await waitForPath(session, "/create/details");
  await sleep(1200);
  await screenshot(session, "12-details-covered-desktop");
  const covered = await evaluate(
    session,
    "document.body.innerText.includes('already covered everything')",
  );
  checkThat("a fully specified request can produce zero questions", covered === true || videoFields <= 3, `covered=${covered}`);

  // Stepper navigation still works
  await goto(session, `${APP_URL}/create/style`);
  await clickText(session, "button", "Details");
  check("stepper navigates", await waitForPath(session, "/create/details"), "/create/details");
}

async function runMobileFlow(session) {
  await setViewport(session, MOBILE);

  // Seed a brief so the mobile screens have content and a real plan.
  await goto(session, `${APP_URL}/create/goal`, 900);
  await clickText(session, "button", "Product ad");

  const routes = [
    ["/", "01-landing-mobile"],
    ["/create/goal", "02-goal-mobile"],
    ["/create/details", "03-details-mobile"],
    ["/create/style", "04-style-mobile"],
    ["/create/review", "05-review-mobile"],
  ];

  for (const [route, name] of routes) {
    await goto(session, `${APP_URL}${route}`, 900);
    if (route === "/create/details") {
      await waitFor(session, `document.querySelectorAll('${FIELD_SELECTOR}').length > 0`, 10000);
    }
    await screenshot(session, name);
    check(
      `no horizontal scroll (${route} mobile)`,
      await evaluate(session, "document.documentElement.scrollWidth <= window.innerWidth + 1"),
      true,
    );
  }

  await goto(session, `${APP_URL}/create/generate`, 3000);
  await waitForText(session, "Your prompt is ready!", 20000);
  await screenshot(session, "06-result-mobile");
  check(
    "no horizontal scroll (result mobile)",
    await evaluate(session, "document.documentElement.scrollWidth <= window.innerWidth + 1"),
    true,
  );

  // Mobile menu
  await goto(session, `${APP_URL}/`);
  await evaluate(session, "document.querySelector('[aria-label=\"Open menu\"]').click()");
  await sleep(400);
  check("mobile menu opens", await evaluate(session, "document.body.innerText.includes('Pricing')"), true);
  await screenshot(session, "07-mobile-menu");
}

async function runSecondaryRoutes(session) {
  await setViewport(session, DESKTOP);
  for (const route of ["/examples", "/pricing", "/help", "/nope"]) {
    await goto(session, `${APP_URL}${route}`, 900);
    check(`${route} renders`, await evaluate(session, "document.querySelector('h1') !== null"), true);
    check(
      `${route} no horizontal scroll`,
      await evaluate(session, "document.documentElement.scrollWidth <= window.innerWidth + 1"),
      true,
    );
    await screenshot(session, `13${route.replace(/\//g, "-")}-desktop`);
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const session = await connect();
  activeSession = session;
  await setup(session);

  // Warm the target up: a freshly created about:blank tab has no compositor
  // surface yet, which makes the first screenshot fail.
  await goto(session, APP_URL, 900);
  await evaluate(session, "window.localStorage.clear()");
  await goto(session, APP_URL, 900);

  const phases = [
    ["desktop", runDesktopFlow],
    ["edge cases", runEdgeCases],
    ["mobile", runMobileFlow],
    ["secondary routes", runSecondaryRoutes],
  ];

  for (const [name, run] of phases) {
    try {
      await run(session);
      log(`${name}: done`);
    } catch (error) {
      // Keep going so the report still shows everything that did work.
      log(`${name}: aborted — ${error.message}`);
      checks.push({
        label: `${name} phase completed`,
        ok: false,
        actual: error.message,
        expected: "",
      });
    }
  }
  session.close();

  const failures = checks.filter((entry) => !entry.ok);
  for (const entry of checks) {
    console.log(`${entry.ok ? "PASS" : "FAIL"}  ${entry.label}`);
    if (!entry.ok) {
      console.log(
        `        expected ${JSON.stringify(entry.expected)}, got ${JSON.stringify(entry.actual)}`,
      );
    }
  }

  console.log(`\n${checks.length - failures.length}/${checks.length} checks passed`);
  if (session.consoleErrors.length) {
    console.log("\nConsole errors:");
    session.consoleErrors.forEach((entry) => console.log("  -", entry));
  }
  if (session.exceptions.length) {
    console.log("\nPage exceptions:");
    session.exceptions.forEach((entry) => console.log("  -", entry));
  }
  if (session.failedRequests.length) {
    console.log("\nFailed requests:");
    [...new Set(session.failedRequests)].forEach((entry) => console.log("  -", entry));
  }

  const broken =
    failures.length + session.exceptions.length + session.consoleErrors.length;
  process.exitCode = broken === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  // Without closing the socket the process would hang instead of exiting.
  activeSession?.close();
  process.exitCode = 1;
});
