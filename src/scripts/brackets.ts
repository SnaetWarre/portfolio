// The detection box from the pallet scene, for the page itself: four corners that
// glide from one thing to the next on the shared spring.
import { at } from "./shared";
import { advance, reducedMotion } from "./spring";

export interface Brackets {
  el: HTMLElement;
  to(target: Element | null): void;
  /** Jump to where the target is now, after a layout change. */
  refresh(): void;
  remove(): void;
}

/** `parent` must be positioned; the box is placed relative to it. */
export function brackets(parent: HTMLElement, onMove?: (x: number, y: number, w: number, h: number) => void): Brackets {
  const el = document.createElement("div");
  el.className = "brackets";
  el.setAttribute("aria-hidden", "true");
  parent.append(el);
  const [x, y, w, h] = [at(0), at(0), at(0), at(0)];
  let target: Element | null = null, goal = [0, 0, 0, 0], raf = 0, last = 0;

  const measure = () => {
    const box = target!.getBoundingClientRect(), base = parent.getBoundingClientRect();
    goal = [box.left - base.left - 6, box.top - base.top - 3, box.width + 12, box.height + 6];
  };
  const paint = () => {
    el.style.transform = `translate(${x.x}px, ${y.x}px)`;
    el.style.width = `${w.x}px`;
    el.style.height = `${h.x}px`;
    onMove?.(x.x, y.x, w.x, h.x);
  };
  const jump = () => {
    [x, y, w, h].forEach((s, i) => Object.assign(s, at(goal[i])));
    paint();
  };
  const frame = (now: number) => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    let moving = false;
    [x, y, w, h].forEach((s, i) => {
      advance(s, goal[i], dt, 0.34);
      moving ||= Math.abs(s.x - goal[i]) > 0.1 || Math.abs(s.v) > 4;
    });
    if (moving) paint();
    else jump();
    raf = moving ? requestAnimationFrame(frame) : 0;
  };

  return {
    el,
    to(next) {
      if (next === target) return;
      const fresh = !target;
      target = next;
      el.toggleAttribute("data-on", !!next);
      if (!next) return;
      measure();
      if (fresh || reducedMotion()) return jump();
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    refresh() {
      if (!target) return;
      measure();
      if (!raf) jump();
    },
    remove() {
      cancelAnimationFrame(raf);
      el.remove();
    },
  };
}
