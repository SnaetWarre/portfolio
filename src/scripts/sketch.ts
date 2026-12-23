// The ground every schematic is drawn on: a sharp canvas in the page's own
// colours that only runs while it is on screen and has something to move.
import { reducedMotion } from "./spring";

export interface Pen {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  paper: string;
  still: boolean;
  /** Changes with the size and the theme, for anything drawn ahead of time. */
  version: number;
}

/** A running schematic, as the page sees it. */
export interface Demo {
  /** Do the one thing it is for. */
  act(): void;
  stop(): void;
}

/** `frame` returns true while it wants to keep moving. */
export function sketch(canvas: HTMLCanvasElement, frame: (pen: Pen, dt: number, now: number) => boolean) {
  const ctx = canvas.getContext("2d")!;
  const pen: Pen = { ctx, w: 0, h: 0, ink: "", muted: "", line: "", accent: "", paper: "", still: reducedMotion(), version: 0 };
  let raf = 0, last = 0, seen = false;

  const paint = (dt: number, now: number) => {
    if (!pen.w) return false;
    const dpr = canvas.width / pen.w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, pen.w, pen.h);
    ctx.globalAlpha = 1;
    ctx.font = '11px "OpenMono", ui-monospace, monospace';
    return frame(pen, dt, now);
  };
  const loop = (now: number) => {
    raf = 0;
    const more = paint(last ? Math.min(0.05, (now - last) / 1000) : 0, now);
    last = now;
    if (more && seen && !pen.still) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const wake = () => {
    if (seen && !raf) raf = requestAnimationFrame(loop);
  };
  const setUp = () => {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    pen.w = box.width;
    pen.h = box.height;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    const style = getComputedStyle(document.documentElement);
    for (const name of ["ink", "muted", "line", "accent", "paper"] as const) pen[name] = `rgb(${style.getPropertyValue(`--${name}`).trim()})`;
    pen.version++;
    paint(0, performance.now());
    wake();
  };

  // Both observers call back at once, which also draws the first frame.
  const size = new ResizeObserver(setUp);
  size.observe(canvas);
  const theme = new MutationObserver(setUp);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const dark = matchMedia("(prefers-color-scheme: dark)");
  dark.addEventListener("change", setUp);
  const view = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    wake();
  });
  view.observe(canvas);

  return {
    pen,
    wake,
    stop() {
      seen = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      theme.disconnect();
      view.disconnect();
      dark.removeEventListener("change", setUp);
    },
  };
}

/** Four corners around a box, the site's sign for "found it". */
export function corners(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, arm = 7): void {
  ctx.beginPath();
  for (const [cx, sx] of [[x, 1], [x + w, -1]]) for (const [cy, sy] of [[y, 1], [y + h, -1]]) {
    ctx.moveTo(cx + sx * arm, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * arm);
  }
  ctx.stroke();
}

/** The same "random" number for the same input. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** An ultrasound picture: the wedge a probe sees, as a grid of dots. */
export const FAN = { w: 42, h: 34 };
/** `light` gives the brightness at a point of the wedge, from 0 to 1. */
export const fan = (light: (u: number, v: number, r: number, angle: number) => number, w = FAN.w, h = FAN.h) =>
  Array.from({ length: w * h }, (_, i) => {
    const u = ((i % w) / (w - 1)) * 2 - 1, v = Math.floor(i / w) / (h - 1);
    const r = Math.hypot(u * 0.8, v), angle = Math.atan2(u * 0.8, v);
    // Outside what the probe sees.
    return r > 1 || r < 0.07 || Math.abs(angle) > 0.76 ? -1 : light(u, v, r, angle);
  });
/** Draw a full-size fan, brighter dots larger. */
export function stamp(ctx: CanvasRenderingContext2D, data: number[], x: number, y: number, size: number, alpha = 1): void {
  const step = size / FAN.w;
  data.forEach((v, i) => {
    if (v < 0.04) return;
    ctx.globalAlpha = Math.min(1, v) * alpha;
    const s = step * (0.45 + 0.4 * v);
    ctx.fillRect(x + (i % FAN.w) * step, y + Math.floor(i / FAN.w) * step, s, s);
  });
  ctx.globalAlpha = 1;
}
