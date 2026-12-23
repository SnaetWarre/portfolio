// Scrolling on one spring. Another key press mid-glide keeps the speed; a wheel,
// a finger or a click hands the page straight back.
import { at, clamp } from "./shared";
import { advance, reducedMotion } from "./spring";

const y = at(0);
let goal = 0, raf = 0, last = 0;

export const gliding = () => raf !== 0;
/** Where the page is, or where it is about to be. */
export const scrollGoal = () => (raf ? goal : scrollY);

const stop = () => {
  cancelAnimationFrame(raf);
  raf = 0;
  y.v = 0;
};

const frame = (now: number) => {
  advance(y, goal, Math.min(0.04, (now - last) / 1000), 0.55);
  last = now;
  const done = Math.abs(y.x - goal) < 0.5 && Math.abs(y.v) < 8;
  scrollTo({ top: done ? goal : y.x, behavior: "instant" });
  if (done) stop();
  else raf = requestAnimationFrame(frame);
};

export function glideTo(top: number): void {
  goal = Math.round(clamp(top, 0, document.documentElement.scrollHeight - innerHeight));
  if (reducedMotion()) return scrollTo({ top: goal, behavior: "instant" });
  if (raf || Math.abs(goal - scrollY) < 1) return;
  y.x = scrollY;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

for (const type of ["wheel", "touchstart", "pointerdown"]) addEventListener(type, stop, { passive: true, capture: true });
document.addEventListener("astro:before-swap", stop);
