// Loaded on every page: sound, keys, the way a page arrives, and the doors to
// everything that only loads when someone asks for it.
import { emailAddress } from "./email";
import { robotView, shared } from "./shared";
import { startRail, stepSection } from "./rail";
import { loadCues, play, setSound, soundOn } from "./sound";
import { settle } from "./spring";

/* ---- sound switch ---- */

const soundToggle = () => document.querySelector<HTMLButtonElement>("[data-sound-toggle]");
function showSound(): void {
  soundToggle()?.setAttribute("aria-pressed", String(soundOn()));
}

// iPhones and iPads mute the site in silent mode, and no page can tell. Someone
// who turns sound off and on again probably hears nothing. iPads call themselves Macs.
const canBeSilent = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
let mutedAt = -Infinity, noteTimer = 0;
function silentNote(): void {
  const note = document.querySelector<HTMLElement>("[data-silent-note]");
  if (!note || !canBeSilent) return;
  clearTimeout(noteTimer);
  const show = soundOn() && performance.now() - mutedAt < 5000;
  if (!soundOn()) mutedAt = performance.now();
  note.hidden = !show;
  if (!show) return;
  note.textContent = "Hear nothing? You're probably in silent mode, silly.";
  settle(note, { opacity: 0, transform: "translateY(10px)" });
  noteTimer = window.setTimeout(() => { note.hidden = true; }, 6000);
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const hit = event.target.closest<HTMLElement>("button, a[href], [data-secret]");
  // No sounds on a page without a way to mute them.
  if (!hit || !soundToggle()) return;
  if (hit.matches("[data-sound-toggle]")) {
    setSound(!soundOn());
    showSound();
    silentNote();
    void play("copied");
  } else if (hit.dataset.secret) {
    // Someone selecting text isn't looking for a secret.
    if (!getSelection()?.isCollapsed) return;
    void import("./secrets").then(({ reveal }) => reveal(hit));
  } else if (hit.matches("[data-theme-toggle]")) {
    void play("latch", 1);
  } else if (!hit.matches("[data-copy-email], [data-quiet], .robot-exit")) {
    void play(hit.matches("button") ? "grip" : "tick");
  }
});

/* ---- email ---- */

// The link leads to the contact lines until a click turns it into the address.
document.addEventListener("click", (event) => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[data-email]");
  if (link) link.href = `mailto:${emailAddress()}`;
}, { capture: true });

/* ---- keys ---- */

const OWN_KEYS = "input, textarea, select, audio, video, iframe, [contenteditable], [role=slider], [role=tab], [role=menu], [role=listbox], [role=grid]";
/** True when the arrow would scroll something sideways or belongs to a control. */
function busy(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(OWN_KEYS)) return true;
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && (el === document.documentElement || /auto|scroll/.test(getComputedStyle(el).overflowX))) return true;
  }
  return false;
}

const HOLD = 450;
let down = "", downAt = 0, steppedAt = 0;
document.addEventListener("keydown", (event) => {
  const { key } = event;
  if (key === "Escape") return shared.home?.halt();
  if (!/^Arrow/.test(key) || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (busy(event.target)) return;
  const by = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  const { home } = shared;
  // Up and down keep scrolling the long pages, where people read with them.
  if (!home && /Up|Down/.test(key)) return;
  const now = performance.now();
  if (!event.repeat) {
    down = key;
    downAt = now;
  } else if (down !== key) return;
  // A key that repeats for this long is a real hold.
  if (home && key === "ArrowRight" && event.repeat) {
    event.preventDefault();
    if (now - downAt > HOLD) home.hold();
    return;
  }
  const along = key === "ArrowUp" || key === "ArrowDown";
  if (event.repeat && now - steppedAt < (home && along ? 420 : 170)) return event.preventDefault();
  const moved = !home ? stepSection(by) : along ? home.step(by) : home.act(by);
  if (!moved) return;
  steppedAt = now;
  event.preventDefault();
  if (!home) void play("servo", by);
});
document.addEventListener("keyup", (event) => {
  if (event.key !== down) return;
  down = "";
  shared.home?.release();
});

/* ---- page changes ---- */

let direction = 1;
document.addEventListener("astro:before-preparation", (event) => {
  direction = event.direction === "back" ? -1 : 1;
});
document.addEventListener("astro:after-swap", () => {
  settle(document.querySelector("main"), { opacity: 0, transform: `translateX(${direction * 14}px)` });
});
document.addEventListener("astro:page-load", () => {
  showSound();
  startRail();
  if (robotView()) void import("./robot").then(({ mount }) => mount(true));
  if (soundOn()) void loadCues();
});
