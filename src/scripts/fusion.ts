// The model behind the second place, drawn from the paper: two views of one heart
// go through the same encoder, attention weighs them into one patient, and two
// heads read the result. A missing view gets no attention at all.
import { at, clamp } from "./shared";
import { fan, hash, sketch, stamp, FAN, type Demo } from "./sketch";
import { play } from "./sound";
import { advance } from "./spring";

type Chamber = [x: number, y: number, rx: number, ry: number, beat: number];
// The apex is at the top. Atria fill while the ventricles empty.
const VIEWS: { name: string; chambers: Chamber[] }[] = [
  { name: "four chambers", chambers: [[0.17, 0.44, 0.15, 0.22, 1], [-0.2, 0.47, 0.12, 0.18, 1], [0.2, 0.81, 0.15, 0.1, -1], [-0.21, 0.8, 0.14, 0.1, -1]] },
  { name: "two chambers", chambers: [[0.02, 0.45, 0.18, 0.24, 1], [0.05, 0.83, 0.18, 0.1, -1]] },
];
const heart = (view: number, beat: number) => fan((u, v, r, angle) => {
  let edge = 9;
  for (const [x, y, rx, ry, way] of VIEWS[view].chambers) {
    const swell = 1 + 0.17 * way * beat;
    edge = Math.min(edge, (Math.hypot((u - x) / (rx * swell), (v - y) / (ry * swell)) - 1) * Math.min(rx, ry));
  }
  if (edge < 0) return 0.05;
  return edge < 0.05 ? 0.95 : 0.36 + 0.14 * Math.sin(r * 24 + view * 2 + angle * 5) + 0.18 * hash(Math.round(u * 40) * 31 + Math.round(v * 40) * 57 + view * 101);
});

export function start(canvas: HTMLCanvasElement, root: HTMLElement): Demo {
  const tell = root.querySelector<HTMLElement>("[data-say]")!, button = root.querySelector<HTMLElement>("[data-act]")!;
  const on = [true, true], share = [at(0.5), at(0.5)];
  let time = 0, size = 0, rowY = [0, 0];

  const { wake, stop } = sketch(canvas, (pen, dt) => {
    const { ctx, w, h, ink, muted, line, accent } = pen;
    time += dt;
    const small = w < 560, beat = Math.cos(time * 5.4);
    size = Math.min(h * 0.4, w * 0.2);
    const tall = size * (FAN.h / FAN.w), mid = h / 2 + 6;
    rowY = [h * 0.25 + 6, h * 0.75 + 6];
    const text = (words: string, x: number, y: number, colour = muted, align: CanvasTextAlign = "left") => {
      ctx.fillStyle = colour;
      ctx.textAlign = align;
      ctx.fillText(words, x, y);
      ctx.textAlign = "left";
    };

    // Attention drifts a little with every beat, and always adds up to one.
    const lean = 0.5 + 0.16 * Math.sin(time * 0.9), want = on[0] && on[1] ? [lean, 1 - lean] : [+on[0], +on[1]];
    share.forEach((s, i) => {
      if (pen.still) s.x = want[i];
      else advance(s, want[i], dt, 0.9);
    });

    const box = small ? 62 : 104, boxX = small ? size + 22 : w * 0.31, end = small ? 104 : Math.min(200, w * 0.2);
    const meet = small ? boxX + box + 34 : w * 0.64, patient = meet + (small ? 12 : 34), heads = w - end;
    /** A soft S between two points, with dots running along it. */
    const wire = (ax: number, ay: number, bx: number, by: number, weight: number, colour: string, offset: number) => {
      const bend = (bx - ax) / 2;
      ctx.strokeStyle = weight > 0.02 ? colour : line;
      ctx.lineWidth = 1 + weight * 3;
      ctx.setLineDash(weight > 0.02 ? [] : [2, 4]);
      ctx.globalAlpha = 0.35 + 0.65 * clamp(weight * 1.6, 0, 1);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(ax + bend, ay, bx - bend, by, bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (weight <= 0.02 || pen.still) return;
      ctx.fillStyle = colour;
      const gap = Math.max(1, Math.round((bx - ax) / 60));
      for (let i = 0; i < gap; i++) {
        const t = (time * (55 / (bx - ax)) + offset + i / gap) % 1, s = 1 - t, d = 3 + weight * 4;
        const x = s ** 3 * ax + 3 * s * s * t * (ax + bend) + 3 * s * t * t * (bx - bend) + t ** 3 * bx;
        const y = s ** 3 * ay + 3 * s * s * t * ay + 3 * s * t * t * by + t ** 3 * by;
        ctx.fillRect(x - d / 2, y - d / 2, d, d);
      }
    };

    VIEWS.forEach(({ name }, i) => {
      const y = rowY[i], live = on[i], feature = small ? boxX + box : w * 0.46;
      ctx.globalAlpha = 1;
      text(live ? name : "missing", 0, y - tall / 2 - 8, live ? muted : accent);
      ctx.fillStyle = ink;
      // A view that is missing stops beating and fades back.
      stamp(ctx, heart(i, live ? beat : 0), 0, y - tall / 2, size, live ? 1 : 0.22);
      wire(size + 6, y, boxX, mid + (i ? 14 : -14), live ? 0.12 : 0, ink, i * 0.4);
      if (!small) {
        wire(boxX + box, mid + (i ? 14 : -14), feature, y, live ? 0.12 : 0, ink, i * 0.4 + 0.2);
        // What the encoder saw, as a handful of numbers.
        for (let n = 0; n < 9; n++) {
          const tallness = live ? 5 + 20 * Math.abs(Math.sin(n * 2.4 + i * 1.7 + time * (0.7 + hash(n + i * 9)))) : 2;
          ctx.fillStyle = live ? ink : muted;
          ctx.fillRect(feature + 8 + n * 7, y - tallness / 2, 3.5, tallness);
        }
      }
      wire(small ? feature : feature + 78, small ? mid + (i ? 14 : -14) : y, meet, mid + (i ? 6 : -6), share[i].x, accent, i * 0.5);
    });

    ctx.lineWidth = 1;
    ctx.strokeStyle = ink;
    ctx.strokeRect(boxX + 0.5, mid - 27.5, box, 55);
    text("EchoPrime", boxX + box / 2, mid + 4, ink, "center");
    if (!small) {
      text("attention", (w * 0.46 + 86 + meet) / 2, mid + 4, muted, "center");
      text("one patient", patient - 4, mid + 62, muted, "center");
    }

    // Both views in one column, mixed by their share.
    const cells = 10, cell = small ? 7 : 9;
    for (let n = 0; n < cells; n++) {
      const mix = share[0].x * Math.abs(Math.sin(n * 2.4 + time * 0.8)) + share[1].x * Math.abs(Math.sin(n * 1.3 + 2 + time * 0.6));
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.2 + 0.8 * mix;
      ctx.fillRect(patient - 8, mid + (n - cells / 2) * cell, 9, cell - 2);
    }
    ctx.globalAlpha = 1;

    // The two answers: how much each beat pumps, and whether that is too little.
    const answers = [["ejection", "fraction"], ["weak left", "ventricle?"]];
    answers.forEach(([a, b], i) => {
      const y = rowY[i], x = heads + 8;
      wire(patient + 6, mid, heads, y, 0.16, ink, i * 0.3);
      text(small ? a : `${a} ${b}`, x, y - (small ? 22 : 24), ink);
      if (small) text(b, x, y - 9, ink);
      ctx.strokeStyle = i ? line : muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (!i) {
        // The size of the chamber, beat after beat.
        for (let n = 0; n <= end - 8; n += 2) ctx.lineTo(x + n, y + 8 + 11 * Math.cos((time - (end - 8 - n) * 0.018) * 5.4));
        ctx.stroke();
      } else {
        ctx.strokeRect(x + 0.5, y + 2.5, end - 10, 9);
        ctx.fillStyle = accent;
        ctx.fillRect(x + 3, y + 5, (end - 15) * (0.5 + 0.14 * (share[0].x - share[1].x) + 0.05 * Math.sin(time * 1.3)), 5);
      }
    });
    return true;
  });

  const toggle = (i: number) => {
    on[i] = !on[i];
    // It needs something to look at.
    const swapped = !on[0] && !on[1];
    if (swapped) on[1 - i] = true;
    tell.textContent = on[0] && on[1] ? "Both views are back, and share the attention." : swapped ? "Swapped. It needs at least one view." : "One view missing. The other gets all the attention.";
    button.textContent = on[0] && on[1] ? "Leave one out" : "Put it back";
    void play(on[i] ? "pick" : "place");
    wake();
  };
  const under = (event: MouseEvent) => {
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    return x < size + 10 ? rowY.findIndex((row) => Math.abs(y - row) < size / 2) : -1;
  };
  canvas.addEventListener("pointermove", (event) => { canvas.style.cursor = under(event) < 0 ? "" : "pointer"; });
  canvas.addEventListener("click", (event) => {
    const hit = under(event);
    if (hit >= 0) toggle(hit);
  });

  let turn = 0;
  return { act: () => toggle(on[0] && on[1] ? (turn = 1 - turn) : on.indexOf(false)), stop };
}
