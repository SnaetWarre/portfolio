// The one physics model behind every moving part: a critically damped spring,
// solved exactly, so a new target mid-flight keeps the current speed.
export interface Spring {
  x: number;
  v: number;
}

/** Move `s` towards `to` for `dt` seconds. It settles in about `time` seconds. */
export function advance(s: Spring, to: number, dt: number, time: number): void {
  const w = 8 / time;
  const offset = s.x - to;
  const push = s.v + w * offset;
  const decay = Math.exp(-w * dt);
  s.x = to + (offset + push * dt) * decay;
  s.v = (s.v - w * push * dt) * decay;
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
export const reducedMotion = () => still.matches;

/** Animate with the same spring shape as the CSS. Does nothing under reduced motion. */
export function settle(el: Element | null, from: Keyframe, ms = 260): void {
  if (!el || still.matches) return;
  const easing = getComputedStyle(document.documentElement).getPropertyValue("--settle").trim() || "ease-out";
  el.animate([from, {}], { duration: ms, easing });
}

/** Change a short label with a small upward roll. */
export function relabel(el: HTMLElement, text: string): void {
  if (el.textContent === text) return;
  el.textContent = text;
  settle(el, { transform: "translateY(60%)", opacity: 0 }, 220);
}
