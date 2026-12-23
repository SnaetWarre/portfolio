// Robot view: the site as the vision system sees it. A scan line crosses every
// new page, finds what you can use, and one box follows what you point at.
import { brackets, type Brackets } from "./brackets";
import { clamp, robotView, setRobotView, shared, smooth } from "./shared";
import { play } from "./sound";
import { reducedMotion, settle } from "./spring";

const THINGS = "a[href], button, h1, [data-secret]";
const SWEEP = 1100;
let layer: HTMLElement | undefined, marker: Brackets | undefined, label: HTMLElement | undefined;
let sweeping = 0, forget = 0;

function ground(): HTMLElement {
  if (!layer?.isConnected) {
    layer = document.createElement("div");
    layer.className = "robot-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
  }
  return layer;
}

/** Put a box around something for a moment. */
export function detect(el: Element, delay = 0, life = 900): void {
  const box = el.getBoundingClientRect(), base = ground().getBoundingClientRect();
  const mark = document.createElement("div");
  mark.className = "brackets";
  mark.toggleAttribute("data-secret-box", el.matches("[data-secret]"));
  mark.style.cssText = `left:${box.left - base.left - 6}px;top:${box.top - base.top - 3}px;width:${box.width + 12}px;height:${box.height + 6}px`;
  layer!.append(mark);
  mark.animate(
    [
      { opacity: 0, transform: "scale(1.12)" },
      { opacity: 1, transform: "none", offset: 0.2, easing: "linear" },
      { opacity: 1, offset: 0.75 },
      { opacity: 0 },
    ],
    { duration: life, delay, fill: "both", easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  ).onfinish = () => mark.remove();
}

/** Things to box, in reading order, that are on screen now. */
export function thingsInView(): Element[] {
  return [...document.querySelectorAll(THINGS)].filter((el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.top < innerHeight && !el.closest(".robot-exit") && getComputedStyle(el).opacity !== "0" && box.right > 0;
  });
}

function sweep(on: boolean): void {
  cancelAnimationFrame(sweeping);
  const cell = shared.home?.cell;
  if (reducedMotion()) {
    if (cell) {
      cell.colourFrom = on ? -9 : 9;
      cell.redraw();
    }
    return;
  }
  const line = document.createElement("div");
  line.className = "scan-line";
  ground().append(line);
  line.animate([{ transform: "translateY(0)" }, { transform: "translateY(100vh)" }], { duration: SWEEP, easing: "ease-in-out" }).onfinish = () => line.remove();
  // Where an ease-in-out line is at a given moment, turned around.
  for (const el of on ? thingsInView() : []) {
    const p = clamp(el.getBoundingClientRect().top / innerHeight, 0, 1);
    detect(el, SWEEP * (0.1 + 0.8 * p), 1100);
  }
  if (!cell) return;
  const start = performance.now();
  const frame = (now: number) => {
    const p = smooth(0, SWEEP, now - start), front = 1.4 - 1.6 * p;
    // Turning off runs the same front, so colour drains from the top down.
    cell.colourFrom = on ? front : 9;
    if (now - start < SWEEP) sweeping = requestAnimationFrame(frame);
    else cell.colourFrom = on ? -9 : 9;
  };
  sweeping = requestAnimationFrame(frame);
}

const point = (event: Event) => {
  if (!robotView() || !(event.target instanceof Element)) return;
  const el = event.target.closest("a[href], button, [data-secret]");
  clearTimeout(forget);
  // The menu and the contents list have a box of their own.
  if (el && !el.closest("[data-menu], .rail")) marker?.to(el);
  else forget = window.setTimeout(() => marker?.to(null), 400);
};
document.addEventListener("pointerover", point);
document.addEventListener("focusin", point);

export function mount(scan: boolean): void {
  const body = ground();
  marker?.remove();
  marker = brackets(body, (x, y, w, h) => {
    if (!label) return;
    // In the margin beside an article, never on top of it. The home page has room.
    const edge = shared.home ? 0 : document.querySelector("[data-topline]")?.getBoundingClientRect().right ?? 0;
    label.style.left = `${Math.max(w, edge - x) + 12}px`;
    label.textContent = `x ${Math.round(x)} y ${Math.round(y)}\nw ${Math.round(w)} h ${Math.round(h)}`;
  });
  label = document.createElement("span");
  marker.el.append(label);

  const exit = document.createElement("button");
  exit.type = "button";
  exit.className = "robot-exit";
  exit.textContent = "leave robot view";
  exit.addEventListener("click", () => switchView(false));
  document.querySelector(".robot-exit")?.remove();
  document.querySelector("[data-topline]")?.append(exit);
  settle(exit, { opacity: 0, transform: "translateY(-6px)" });
  if (scan) sweep(true);
}

export function switchView(on: boolean): void {
  setRobotView(on);
  void play("latch", on ? 1 : -1);
  if (on) return mount(true);
  marker?.remove();
  marker = undefined;
  // Keyboard users keep their place when the button they pressed goes away.
  const exit = document.querySelector<HTMLElement>(".robot-exit");
  if (exit === document.activeElement) document.querySelector<HTMLElement>("[data-theme-toggle]")?.focus();
  exit?.remove();
  sweep(false);
}
