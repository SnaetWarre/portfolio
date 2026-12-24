#!/usr/bin/env node
// Drive the site's interactions with real key, mouse and touch input.
//
// usage: interact.mjs <baseUrl> <outDir> [--only name,name]
//
// Every scenario runs in its own browser context, all at once, so the run takes
// about as long as the longest one: a full hold of the right arrow, 50 seconds.
// Prints ok/FAIL per scenario, saves PNGs, exits 1 on any failure.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const [baseUrl, outDir, , only] = process.argv.slice(2);
if (!baseUrl || !outDir) {
  console.error("usage: interact.mjs <baseUrl> <outDir> [--only name,name]");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const port = 9800 + Math.floor(Math.random() * 190);
const profile = `/tmp/verify-portfolio/chrome-${port}`;
const chrome = spawn("google-chrome-stable", [
  "--headless=new", `--remote-debugging-port=${port}`, "--no-first-run", "--hide-scrollbars", "--mute-audio",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
  `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });
const quit = (code) => {
  chrome.once("exit", () => {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    process.exit(code);
  });
  chrome.kill("SIGKILL");
};
process.on("unhandledRejection", (error) => { console.error(error); quit(2); });

let version;
for (let i = 0; i < 50 && !version; i++) {
  version = await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json(), () => sleep(200));
}
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let nextId = 0;
const pending = new Map(), errors = new Map();
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  } else if (m.method === "Runtime.exceptionThrown") {
    errors.get(m.sessionId)?.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  pending.set(++nextId, { resolve, reject });
  ws.send(JSON.stringify({ id: nextId, method, params, sessionId }));
});

const KEYS = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Escape: 27, Enter: 13, Tab: 9 };
// Counts what the page starts, so leaks and early audio show up.
const SPY = `
  window.spy = { contexts: [], frames: 0 };
  const Real = window.AudioContext;
  window.AudioContext = class extends Real { constructor(...a) { super(...a); spy.contexts.push(this); } };
  const raf = window.requestAnimationFrame.bind(window);
  window.spy.raf = raf;
  window.requestAnimationFrame = (fn) => { spy.frames++; return raf(fn); };
`;

async function open(name, path, { width = 1440, height = 900, touch = false, still = false, dark = false, fresh = false } = {}) {
  const { browserContextId } = await send("Target.createBrowserContext");
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, width, height, newWindow: true });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  errors.set(sessionId, []);
  const cdp = (method, params) => send(method, params, sessionId);
  await Promise.all([cdp("Page.enable"), cdp("Runtime.enable"), cdp("DOM.enable")]);
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch });
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  if (touch) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
  await cdp("Emulation.setEmulatedMedia", { features: [
    { name: "prefers-reduced-motion", value: still ? "reduce" : "no-preference" },
    { name: "prefers-color-scheme", value: dark ? "dark" : "light" },
  ] });
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: SPY });
  // Most scenarios start muted and in a set theme; "fresh" is a first visit.
  if (!fresh) await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `
    for (const [key, value] of [["portfolio-sound", "off"], ["portfolio-theme", "${dark ? "dark" : "light"}"]])
      localStorage.getItem(key) ?? localStorage.setItem(key, value);
  ` });
  await cdp("Page.navigate", { url: baseUrl + path });
  const page = {
    cdp,
    errors: errors.get(sessionId),
    async eval(fn, ...args) {
      const { result, exceptionDetails } = await cdp("Runtime.evaluate", {
        expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: false,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    async until(fn, ms = 5000, ...args) {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await page.eval(fn, ...args)) return;
      throw new Error(`timed out waiting for ${fn}`);
    },
    key: (type, key, extra = {}) => cdp("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: KEYS[key], ...(key === "Enter" && type === "rawKeyDown" ? { text: "\r" } : {}), ...extra }),
    async tap(key, extra) {
      await page.key("rawKeyDown", key, extra);
      await page.key("keyUp", key, extra);
    },
    /** Hold a key the way an operating system does: a pause, then repeats. */
    async hold(key, ms, during = async () => {}) {
      const start = Date.now();
      await page.key("rawKeyDown", key);
      await sleep(400);
      let busy = during(0);
      while (Date.now() - start < ms) {
        await page.key("rawKeyDown", key, { autoRepeat: true });
        await sleep(33);
      }
      await busy;
      await page.key("keyUp", key);
    },
    centre: (selector) => page.eval((s) => {
      const box = document.querySelector(s).getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }, selector),
    async click(selector) {
      const p = await page.centre(selector);
      await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", ...p });
      for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, ...p, button: "left", clickCount: 1 });
    },
    touch: (type, points = []) => cdp("Input.dispatchTouchEvent", { type, touchPoints: points }),
    /** Scroll a chapter into view. */
    show: (id) => page.eval((i) => i === "top" ? scrollTo(0, 0) : document.getElementById(i).scrollIntoView({ behavior: "instant" }), id),
    /** Follow a link and wait for the client router. */
    async follow(selector) {
      const before = await page.eval(() => location.pathname);
      await page.click(selector);
      await page.until((p) => location.pathname !== p, 5000, before);
      await sleep(400);
    },
    async shot(label) {
      const { data } = await cdp("Page.captureScreenshot", { format: "png" });
      writeFileSync(`${outDir}/${name}-${label}.png`, Buffer.from(data, "base64"));
    },
    state: () => page.eval(() => ({
      chapter: document.querySelector("[data-current]")?.id,
      status: document.querySelector("[data-status]")?.textContent,
      hint: document.querySelector("[data-hint]")?.textContent,
      live: !!document.querySelector("[data-live]"),
      robot: !!document.querySelector(".robot-exit"),
      focus: document.activeElement?.textContent?.trim().slice(0, 40),
      path: location.pathname,
      scroll: Math.round(scrollY),
      audio: spy.contexts.map((c) => c.state),
    })),
  };
  await page.until(() => document.readyState === "complete");
  await sleep(500);
  return page;
}

const scenarios = {
  async keys() {
    const page = await open("keys", "");
    const status = async () => (await page.state()).status;
    const down = async () => {
      await page.tap("ArrowDown");
      await sleep(1500);
      return page.state();
    };
    assert.deepEqual((await page.state()).audio, [], "no audio on load");
    await page.tap("ArrowRight");
    await page.tap("ArrowRight");
    assert.equal(await status(), "Sack 3 of 20");
    await page.tap("ArrowLeft");
    assert.equal(await status(), "Sack 2 of 20");
    for (const modifiers of [1, 2, 4, 8]) await page.tap("ArrowRight", { modifiers });
    assert.equal(await status(), "Sack 2 of 20", "modifier shortcuts are left alone");
    await page.eval(() => {
      const field = document.createElement("input");
      field.id = "field";
      document.querySelector("header").append(field);
      field.focus();
    });
    await page.tap("ArrowRight");
    assert.equal(await status(), "Sack 2 of 20", "form fields keep their arrows");
    await page.eval(() => document.querySelector("#field").remove());

    assert.equal((await down()).chapter, "captic");
    assert.equal((await down()).chapter, "inspection");
    await page.tap("ArrowRight");
    assert.match(await page.eval(() => document.querySelector("#inspection [data-say]").textContent), /^Seam open/, "→ works the drawing in view");
    assert.equal((await down()).chapter, "medical");
    const times = () => page.eval(() => [...document.querySelectorAll("#medical dd")].map((el) => el.textContent));
    assert.deepEqual(await times(), ["1,182 s", "80 s"], "the race waits until its bars are in view");
    await page.eval(() => document.querySelector("[data-race]").scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(300);
    await page.click("[data-race]");
    await sleep(1500);
    const [before, after] = await times();
    assert.equal(after, "80 s", "the GPU is done");
    assert.ok(parseInt(before) > 150 && parseInt(before) < 900, `OpenCV is still counting, at ${before}`);
    await page.shot("race");
    assert.equal((await down()).chapter, "award");
    assert.equal((await down()).chapter, "apolloon");
    await page.until(() => document.querySelector(".cluster-row button"));
    await page.click(".cluster-row button");
    await page.until(() => /wins term 2/.test(document.querySelector(".cluster-line").textContent), 9000);
    await sleep(500);
    await page.shot("unplugged");
    assert.equal((await down()).chapter, "plants");
    let s = await down();
    assert.equal(s.chapter, "contact");
    s = await down();
    assert.equal(s.chapter, "contact", "stops at the last chapter");
    assert.equal(s.status, "Sack 2 of 20", "scrolling leaves the pallet alone");
    await page.shot("end");
    assert.equal(s.live, false, "taps never start the show");
    assert.deepEqual(s.audio, [], "no audio while sound is off");
    for (let i = 0; i < 12 && (await page.state()).chapter !== "medical"; i++) {
      await page.tap("ArrowUp");
      await sleep(1000);
    }
    assert.equal((await page.state()).chapter, "medical", "up goes back");
    await page.eval(() => document.querySelector("#medical a").focus());
    await page.tap("Enter");
    await page.until(() => location.pathname.endsWith("ecc-on-the-gpu.html"));
    // On an article left and right walk the sections, up and down just scroll.
    await sleep(500);
    await page.tap("ArrowRight");
    await sleep(900);
    s = await page.state();
    assert.ok(s.scroll > 100);
    const scrolled = await page.eval(() => {
      const event = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      return event.defaultPrevented;
    });
    assert.equal(scrolled, false, "arrow scrolling still works in articles");
  },

  async "old-links"() {
    const page = await open("old-links", "work/apolloon.html");
    await page.until(() => location.hash === "#apolloon" && document.querySelector("[data-current]")?.id === "apolloon");
    await sleep(900);
    await page.shot("landed");
    const top = await page.eval(() => document.querySelector("#apolloon h2").getBoundingClientRect().top);
    assert.ok(top > 60 && top < 260, `lands with the heading near the top, at ${top}`);
  },

  async "full-hold"() {
    const page = await open("full-hold", "");
    await page.click("[data-sound-toggle]");
    await sleep(300);
    assert.deepEqual((await page.state()).audio, ["running"]);
    const phases = new Set(), start = Date.now();
    let flat = 0;
    await page.hold("ArrowRight", 47000, async () => {
      for (const at of [6, 17, 25.3, 31, 34, 39, 43.2, 45]) {
        await sleep(Math.max(0, at * 1000 - (Date.now() - start)));
        phases.add((await page.state()).status);
        await page.shot(`${at}s`);
        if (at === 34) flat = await page.eval(() => new Promise((r) => {
          const before = spy.frames;
          setTimeout(() => r(spy.frames - before), 1000);
        }));
      }
    });
    for (const name of ["Warming up", "Up to speed", "Changing the pallet", "Flat out", "Restacking", "Robot view on"]) assert.ok(phases.has(name), `${name}, got ${[...phases]}`);
    await sleep(2500);
    let s = await page.state();
    assert.equal(s.live, false);
    assert.equal(s.robot, true);
    // It follows you to other pages, and the way out works.
    await page.eval(() => document.querySelector("#medical").scrollIntoView({ behavior: "instant" }));
    await sleep(1200);
    await page.shot("robot-medical");
    await page.follow('#medical a[href$="ecc-on-the-gpu.html"]');
    await sleep(1300);
    const link = await page.centre("[data-secret=nudge]");
    await page.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", ...link });
    await sleep(1200);
    await page.shot("robot-article");
    assert.equal((await page.state()).robot, true);
    await page.click(".robot-exit");
    assert.equal((await page.state()).robot, false);
    await page.follow('[data-topline] a[href$="/portfolio/"]');
    s = await page.state();
    assert.equal(s.robot, false);
    return `${flat} frame requests in one second of the busiest part`;
  },

  async "early-release"() {
    const page = await open("early-release", "");
    await page.until(() => /Sack 2 /.test(document.querySelector("[data-status]").textContent), 7000);
    await page.tap("ArrowLeft");
    await sleep(4500);
    assert.equal((await page.state()).status, "Sack 1 of 20", "the robot stops working alone once you take over");
    await page.hold("ArrowRight", 6000);
    let s = await page.state();
    assert.match(s.status, /^Stopped at \d+ of 40/);
    assert.equal(s.live, false);
    assert.equal(s.robot, false);
    await page.shot("released");
    await page.tap("ArrowRight");
    s = await page.state();
    assert.match(s.status, /^Sack \d+ of 20$/, "keys work right after a release");
  },

  async "blur-and-mute"() {
    const page = await open("blur-and-mute", "");
    await page.click("[data-sound-toggle]");
    const holding = page.hold("ArrowRight", 9000);
    await sleep(2500);
    let s = await page.state();
    assert.equal(s.live, true);
    assert.deepEqual(s.audio, ["running"]);
    await page.click("[data-sound-toggle]");
    await sleep(100);
    s = await page.state();
    assert.deepEqual(s.audio, ["suspended"], "mute silences it at once");
    await page.click("[data-sound-toggle]");
    await sleep(200);
    assert.deepEqual((await page.state()).audio, ["running"], "and it can come back in");
    // Look in the same breath: the scripted key keeps repeating, which a window without focus never sees.
    const live = await page.eval(() => {
      dispatchEvent(new Event("blur"));
      return !!document.querySelector("[data-live]");
    });
    assert.equal(live, false, "losing the window stops it at once");
    await holding;
    // Muted choice survives a reload.
    await page.click("[data-sound-toggle]");
    await page.cdp("Page.reload");
    await sleep(1000);
    assert.equal(await page.eval(() => document.querySelector("[data-sound-toggle]").getAttribute("aria-pressed")), "false");
  },

  async "reduced-motion"() {
    const page = await open("reduced-motion", "", { still: true });
    const frames = await page.eval(() => new Promise((r) => {
      const before = spy.frames;
      setTimeout(() => r(spy.frames - before), 500);
    }));
    assert.equal(frames, 0, "nothing animates at rest");
    await page.tap("ArrowRight");
    assert.equal((await page.state()).status, "Sack 2 of 20");
    await page.hold("ArrowRight", 2400);
    await sleep(300);
    const s = await page.state();
    assert.equal(s.live, false);
    assert.equal(s.robot, true, "the same ending without the show");
    assert.equal(await page.eval(() => document.getAnimations().length), 0);
    await page.shot("robot-view");
    // Every chapter is one step away, with nothing moving.
    for (const chapter of ["captic", "inspection", "medical", "award", "apolloon", "plants", "contact"]) {
      await page.tap("ArrowDown");
      await sleep(700);
      if (["inspection", "medical", "award", "plants"].includes(chapter)) await page.tap("ArrowRight");
      await sleep(300);
      assert.equal((await page.state()).chapter, chapter);
      await page.shot(chapter);
    }
    assert.equal(await page.eval(() => document.querySelector("[data-race]").getClientRects().length), 0, "no race without motion");
  },

  async navigation() {
    const page = await open("navigation", "");
    // Loops running at once: frame requests per frame, whatever the frame rate.
    const loops = () => page.eval(() => new Promise((r) => {
      const before = spy.frames;
      let n = 0;
      const tick = () => (++n < 30 ? spy.raf(tick) : r((spy.frames - before) / n));
      spy.raf(tick);
    }));
    await sleep(800);
    const before = await loops();
    for (let i = 0; i < 3; i++) {
      await page.eval(() => document.querySelector('a[href$="blog/raft-24-hour-race.html"]').click());
      await page.until(() => location.pathname.endsWith("race.html"));
      await sleep(400);
      assert.equal(await page.eval(() => document.querySelectorAll(".rail").length), 1);
      await page.eval(() => history.back());
      await page.until(() => location.pathname.endsWith("/portfolio/"));
      await sleep(500);
    }
    assert.equal(await page.eval(() => document.querySelectorAll(".brackets, .rail").length), 0, "nothing of the article stays behind");
    await sleep(800);
    const after = await loops();
    assert.ok(after < 1.3, `one loop, not several: ${before} then ${after}`);
    await page.eval(() => document.activeElement.blur());
    await page.tap("ArrowRight");
    assert.equal((await page.state()).status, "Sack 2 of 20", "one step per key press");
    // Leaving in the middle of a hold cleans up.
    const holding = page.hold("ArrowRight", 3500);
    await sleep(2000);
    assert.equal((await page.state()).live, true);
    await page.eval(() => document.querySelector('a[href$="ecc-on-the-gpu.html"]').click());
    await holding;
    const s = await page.state();
    assert.match(s.path, /ecc/);
    assert.equal(s.robot, false);
    return `${before.toFixed(2)} loops at first, ${after.toFixed(2)} after three round trips`;
  },

  async mouse() {
    const page = await open("mouse", "", { dark: true });
    await page.show("award");
    await sleep(1600);
    assert.equal((await page.state()).chapter, "award");
    await page.show("top");
    await sleep(1800);
    assert.equal((await page.state()).scroll, 0);
    await page.show("captic");
    await sleep(1000);
    const count = async () => Number((await page.state()).status.match(/Sack (\d+)/)[1]);
    const before = await count();
    await page.click("[data-pick]");
    assert.equal(await count(), before + 1, "one pick per click");
    // A drag turns the pallet and is neither a pick nor a hold.
    const p = await page.centre("[data-stage] canvas");
    await page.cdp("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
    for (let i = 1; i <= 20; i++) {
      await page.cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x + i * 6, y: p.y, button: "left", buttons: 1 });
      await sleep(30);
    }
    await page.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: p.x + 120, y: p.y, button: "left", clickCount: 1 });
    assert.equal(await count(), before + 1);
    assert.equal((await page.state()).live, false);
    // A wheel over a drawing still scrolls the page.
    const { scroll } = await page.state();
    await page.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", ...p, deltaX: 0, deltaY: 300 });
    await sleep(400);
    assert.ok((await page.state()).scroll > scroll + 100, "the stage never traps the wheel");
    await page.show("top");
    await sleep(1800);
    // Copy email says so in place, then puts its label back.
    await page.cdp("Browser.grantPermissions", { permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] }).catch(() => {});
    await page.click("[data-copy-email]");
    await sleep(300);
    const copied = await page.eval(() => [document.querySelector("[data-copy-email]").matches("[data-copied]"), document.querySelector("#copy-notification").textContent]);
    assert.deepEqual(copied, [true, "Copied warresnaet@icloud.com"]);
    // The page never holds the address itself; a click on the link fills it in.
    const mail = () => page.eval(async () => {
      const link = document.querySelector("[data-email]"), before = link.getAttribute("href");
      const raw = (await (await fetch(location.pathname)).text()).includes("warresnaet@");
      addEventListener("click", (e) => e.preventDefault(), { once: true });
      link.click();
      return [before, raw, link.href];
    });
    assert.deepEqual(await mail(), ["#contact", false, "mailto:warresnaet@icloud.com"]);
    await page.click("[data-theme-toggle]");
    await sleep(1200);
    assert.equal(await page.eval(() => document.documentElement.dataset.theme), "light");
    await sleep(3000);
    assert.equal(await page.eval(() => document.querySelector("[data-copied]")), null);
    // Back from an article, the page is where you left it.
    await page.show("apolloon");
    await page.until(() => document.querySelector(".cluster-row button"));
    await sleep(1800);
    await page.follow('#apolloon a[href$="proving-raft-in-bend.html"]');
    await page.eval(() => history.back());
    await page.until(() => location.pathname.endsWith("/portfolio/"));
    await sleep(900);
    assert.equal((await page.state()).chapter, "apolloon");
  },

  async "steady-labels"() {
    // A button that changes its label moves nothing: not the menu, not its neighbours.
    const moved = [];
    const check = async (page, where, scope, trigger, wait = 500) => {
      const boxes = () => page.eval((s) => [...document.querySelectorAll(`${s} :is(nav, a, button, [aria-hidden])`)]
        .filter((el) => el.getClientRects().length)
        .map((el) => {
          const box = el.getBoundingClientRect();
          return [el.matches("nav") ? "nav" : el.textContent.trim(), ...[box.x, box.y, box.width].map((n) => Math.round(n * 10) / 10)];
        }), scope);
      const before = await boxes();
      const label = () => page.eval((s) => document.querySelector(s).textContent + document.querySelector(s).ariaPressed + document.querySelector(s).matches("[data-copied]"), trigger);
      const was = await label();
      await page.click(trigger);
      await sleep(wait);
      const after = await boxes();
      assert.notEqual(await label(), was, `${where} ${trigger} changes`);
      before.forEach(([name, ...box], i) => {
        if (String(box) !== String(after[i].slice(1))) moved.push(`${where} ${trigger}: ${name} ${box} -> ${after[i].slice(1)}`);
      });
    };
    const home = async (width) => {
      const page = await open("steady-labels", "", { width });
      await page.cdp("Browser.grantPermissions", { permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] }).catch(() => {});
      for (const trigger of ["[data-sound-toggle]", "[data-theme-toggle]", "[data-sound-toggle]", "[data-theme-toggle]"]) await check(page, `home ${width}`, "header", trigger, 1200);
      await check(page, `home ${width}`, "#top", "[data-copy-email]");
      await page.shot(`home-${width}`);
    };
    const post = async (width) => {
      const page = await open("steady-labels", "blog/raft-24-hour-race.html", { width });
      for (const trigger of ["[data-sound-toggle]", "[data-theme-toggle]"]) await check(page, `post ${width}`, "[data-topline]", trigger, 1200);
      await page.shot(`post-${width}`);
    };
    await Promise.all([1440, 1024, 390, 320].flatMap((width) => [home(width), post(width)]));
    assert.deepEqual(moved, []);
  },

  async "first-visit"() {
    // The system asks for light; the site is dark with sound on anyway, and silent until a click.
    const page = await open("first-visit", "", { fresh: true });
    const look = () => page.eval(() => [getComputedStyle(document.body).backgroundColor, ...["sound", "theme"].map((n) => document.querySelector(`[data-${n}-toggle]`).ariaPressed), spy.contexts.map((c) => c.state).join()]);
    assert.deepEqual(await look(), ["rgb(9, 9, 11)", "true", "true", ""], "dark, sound on, nothing playing");
    await page.shot("home");
    await page.click("[data-theme-toggle]");
    await sleep(1200);
    assert.deepEqual(await look(), ["rgb(255, 255, 255)", "true", "false", "running"], "the first click has a sound");
    await page.click("[data-sound-toggle]");
    await page.cdp("Page.reload");
    await sleep(1000);
    assert.deepEqual(await look(), ["rgb(255, 255, 255)", "false", "false", ""], "and both choices are kept");
  },

  async "silent-note"() {
    // Off and on again on an iPhone explains silent mode. Nobody else sees it.
    const note = (page) => page.eval(() => { const el = document.querySelector("[data-silent-note]"); return el.hidden ? "" : el.textContent; });
    const visit = async (path, iphone) => {
      const page = await open("silent-note", path, { width: 390, height: 844, touch: iphone, fresh: true });
      if (iphone) {
        await page.cdp("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" });
        await page.cdp("Page.reload");
        await sleep(1000);
      }
      await page.click("[data-sound-toggle]");
      assert.equal(await note(page), "", "one press says nothing");
      await page.click("[data-sound-toggle]");
      await sleep(400);
      if (!iphone) return assert.equal(await note(page), "", "not on a computer");
      assert.match(await note(page), /silent mode/);
      await page.shot(path ? "post" : "home");
      await sleep(6200);
      assert.equal(await note(page), "", "it goes away by itself");
    };
    await Promise.all([visit("", true), visit("blog/raft-24-hour-race.html", true), visit("", false)]);
  },

  async "no-script"() {
    const page = await open("no-script", "404.html");
    await page.cdp("Emulation.setScriptExecutionDisabled", { value: true });
    await page.cdp("Page.navigate", { url: baseUrl });
    await sleep(1200);
    await page.shot("home");
    // The DOM is still readable through CDP: no stage, every chapter in reading order.
    const { root } = await page.cdp("DOM.getDocument");
    const { nodeId } = await page.cdp("DOM.querySelector", { nodeId: root.nodeId, selector: "[data-stage]" });
    await page.cdp("CSS.enable");
    const { computedStyle } = await page.cdp("CSS.getComputedStyleForNode", { nodeId });
    assert.equal(computedStyle.find((p) => p.name === "display").value, "none");
  },

  async touch() {
    const page = await open("touch", "", { width: 390, height: 844, touch: true });
    await page.eval(() => document.querySelector("#captic").scrollIntoView({ behavior: "instant" }));
    await sleep(1500);
    const p = await page.centre("canvas");
    await page.touch("touchStart", [p]);
    await page.touch("touchEnd");
    await sleep(900);
    let s = await page.state();
    assert.equal(s.status, "Sack 2 of 20", "a tap picks the next sack");
    assert.match(s.hint, /^Tap to pick/);
    await page.shot("tapped");
    const q = await page.centre("canvas");
    await page.touch("touchStart", [q]);
    await sleep(3000);
    // A wandering thumb must not end it.
    for (let i = 1; i <= 8; i++) {
      await page.touch("touchMove", [{ x: q.x + i * 2, y: q.y + i * 5 }]);
      await sleep(30);
    }
    s = await page.state();
    assert.equal(s.live, true, "a long press starts the show");
    await page.shot("holding");
    await page.touch("touchEnd");
    assert.match((await page.state()).status, /^Stopped at/);
    // Scrolling by hand visits every chapter.
    const seen = new Set();
    const end = await page.eval(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= end + 120; y += 120) {
      await page.eval((top) => scrollTo(0, top), y);
      // The jump back to the top needs a moment to land.
      await sleep(y ? 30 : 300);
      seen.add((await page.state()).chapter);
    }
    await sleep(400);
    seen.add((await page.state()).chapter);
    assert.deepEqual([...seen], ["top", "captic", "inspection", "medical", "award", "apolloon", "plants", "contact"]);
    await page.eval(() => document.querySelector("#award").scrollIntoView({ behavior: "instant" }));
    await sleep(1200);
    await page.shot("award");
    await page.eval(() => scrollBy(0, 420));
    await sleep(900);
    await page.shot("between");
  },

  async secrets() {
    const page = await open("secrets", "");
    const noted = (text) => page.until((t) => document.querySelector(".find-note")?.textContent.includes(t), 6000, text);
    const go = async (id) => {
      await page.show(id);
      await sleep(1700);
    };
    await page.click("[data-secret=robot]");
    await noted("1 of 5");
    assert.equal((await page.state()).robot, true, "one click is enough for robot view");
    await sleep(1500);
    await page.shot("robot");
    await page.click(".robot-exit");
    await go("medical");
    await page.click("[data-secret=nudge]");
    await noted("2 of 5");
    await go("apolloon");
    await page.click("[data-secret=lap]");
    await sleep(700);
    await page.click("[data-secret=lap]");
    await noted("3 of 5");
    await page.click(".cluster-row button");
    await noted("4 of 5");
    await page.until(() => /wins term 2/.test(document.querySelector(".cluster-line").textContent), 9000);
    await page.click(".cluster-press");
    await page.until(() => /1,116 is on two of three/.test(document.querySelector(".cluster-line").textContent));
    await page.click(".cluster-row button[data-role=leader]");
    await sleep(5000);
    assert.equal(await page.eval(() => document.querySelectorAll(".cluster-row [data-role=leader]").length), 0, "one laptop never leads");
    await go("plants");
    await page.click("[data-secret=labels]");
    await sleep(1000);
    await page.shot("labels");
    await noted("5 of 5 That was all");
    await sleep(1500);
    await page.shot("all");
  },

  async drawings() {
    const page = await open("drawings", "");
    const say = (id) => page.eval((i) => document.querySelector(`#${i} [data-say]`).textContent, id);
    const go = async (id) => {
      await page.show(id);
      await sleep(1700);
    };
    await go("inspection");
    await page.click("#inspection [data-act]");
    assert.match(await say("inspection"), /^Seam open/);
    await sleep(3500);
    await page.shot("seam");
    await page.click("[data-fault=label]");
    assert.equal(await say("inspection"), "Click a sack to take off its label.");
    // A sack comes by under the pointer sooner or later.
    const belt = await page.eval(() => {
      const box = document.querySelector("#inspection canvas").getBoundingClientRect();
      return { x: box.x + box.width * 0.2, y: box.y + box.height * 0.42 };
    });
    for (let i = 0; i < 8 && !/^Label gone/.test(await say("inspection")); i++) {
      await page.cdp("Input.dispatchMouseEvent", { type: "mousePressed", ...belt, button: "left", clickCount: 1 });
      await page.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", ...belt, button: "left", clickCount: 1 });
      await sleep(400);
    }
    assert.match(await say("inspection"), /^Label gone/, "a click on the belt breaks a sack");
    await sleep(3500);
    await page.shot("label");
    await go("medical");
    for (let i = 0; i < 2; i++) {
      await page.until(() => /^Found it/.test(document.querySelector("#medical [data-say]").textContent), 15000);
      await page.shot(`found-${i}`);
      await page.click("#medical [data-act]");
      await sleep(200);
      assert.doesNotMatch(await say("medical"), /^Found it/);
    }
    await go("award");
    await page.click("#award [data-act]");
    assert.match(await say("award"), /^One view missing/);
    await sleep(1000);
    await page.shot("one-view");
    const view = await page.eval(() => {
      const box = document.querySelector("#award canvas").getBoundingClientRect();
      return { x: box.x + 40, y: box.y + box.height * 0.25 };
    });
    for (const type of ["mousePressed", "mouseReleased"]) await page.cdp("Input.dispatchMouseEvent", { type, ...view, button: "left", clickCount: 1 });
    assert.match(await say("award"), /^Swapped/, "it always keeps one view");
    await page.click("#award [data-act]");
    assert.match(await say("award"), /^Both views/);
    await go("plants");
    await page.click("#plants [data-act]");
    await sleep(900);
    await page.shot("labeling");
    await page.until(() => /^Blue labels/.test(document.querySelector("#plants [data-say]").textContent), 15000);
    await page.shot("labeled");
    await page.click("#plants [data-act]");
    assert.match(await say("plants"), /^One column/);
  },

  async "hold-button"() {
    const page = await open("hold-button", "");
    await page.show("captic");
    await sleep(1500);
    await page.shot("captic");
    const p = await page.centre("[data-hold]");
    await page.cdp("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
    await sleep(2500);
    assert.equal((await page.state()).live, true, "holding the button runs the show");
    await page.cdp("Input.dispatchMouseEvent", { type: "mouseReleased", ...p, button: "left", clickCount: 1 });
    await sleep(100);
    assert.match((await page.state()).status, /^Stopped at/);
    await page.eval(() => document.querySelector("[data-hold]").focus());
    await page.hold("Enter", 2000);
    await sleep(100);
    assert.match((await page.state()).status, /^Stopped at/, "and from the keyboard");
  },

  async "post-secrets"() {
    const page = await open("post-secrets", "blog/proving-raft-in-bend.html");
    await page.eval(() => document.querySelector("[data-secret=proof]").scrollIntoView({ block: "center", behavior: "instant" }));
    await page.click("[data-secret=proof]");
    await page.until(() => /ALL PROOFS/.test(document.querySelector(".find-note")?.textContent), 6000);
    assert.equal(await page.eval(() => document.querySelectorAll(":not(nav) > h2 ~ ol .verdict").length), 9);
    await page.eval(() => document.querySelector('[data-topline] a[href$="/portfolio/"]').click());
    await page.until(() => document.querySelector("[data-stage]"));
    await sleep(400);
    await page.eval(() => document.querySelector('a[href$="raft-24-hour-race.html"]').click());
    await page.until(() => location.pathname.endsWith("race.html"));
    await sleep(1200);
    await page.click("[data-secret=raft]");
    await page.until(() => document.querySelector(".cluster"));
  },
};

const names = Object.keys(scenarios).filter((name) => !only || only.split(",").includes(name));
const results = await Promise.all(names.map(async (name) => {
  try {
    const note = await scenarios[name]();
    const thrown = [...errors.values()].flat();
    return { name, ok: true, note: typeof note === "string" ? note : "", thrown };
  } catch (error) {
    return { name, ok: false, note: error.message };
  }
}));
for (const { name, ok, note } of results) console.log(`${ok ? "ok  " : "FAIL"}  ${name.padEnd(16)} ${note}`);
const thrown = [...new Set([...errors.values()].flat())];
for (const error of thrown) console.log(`FAIL  js-error         ${error}`);
quit(results.every((r) => r.ok) && !thrown.length ? 0 : 1);
