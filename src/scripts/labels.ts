// One column per plant disease, a few squares each to stand for its images. A fifth
// starts out labeled. The model fills in the others, the surest first, and leaves
// out the ones it doubts.
import { clamp, smooth } from "./shared";
import { hash, sketch, type Demo } from "./sketch";
import { play } from "./sound";

const COLUMNS = 38, ROWS = 14, ROUNDS = 6;

export function start(canvas: HTMLCanvasElement, root: HTMLElement): Demo {
  const tell = root.querySelector<HTMLElement>("[data-say]")!, button = root.querySelector<HTMLElement>("[data-act]")!;
  // When each square gets its label: 0 from the start, otherwise the round.
  const when = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
    const column = i % COLUMNS, row = Math.floor(i / COLUMNS);
    // Three in every fourteen, anywhere in the column.
    const turn = (r: number) => hash(column * 17.3 + r * 5.9);
    if (Array.from({ length: ROWS }, (_, r) => turn(r)).filter((other) => other < turn(row)).length < 3) return 0;
    // Some diseases are easier to tell apart than others.
    const doubt = hash(i * 3.3) * 0.65 + hash(column * 9.1) * 0.4;
    return doubt > 0.92 ? Infinity : 0.4 + ROUNDS * doubt;
  });
  let time = 0, running = false, done = false, round = 0, born = 0;
  let mouse: [number, number] | undefined, last: [number, number] | undefined, near = 0;
  // The accuracy bar under the grid grows along.
  const bar = [...root.parentElement!.querySelectorAll<HTMLElement>("[data-bar]")].at(-1)!, before = 86.06 / 94.9;
  const grow = (part: number) => { bar.style.transform = part < 1 ? `scaleX(${before + (1 - before) * part})` : ""; };

  const { pen, wake, stop } = sketch(canvas, (pen, dt) => {
    const { ctx, w, h, ink, muted, accent } = pen;
    if (running) time += dt * 1.6;
    // Going back is the same thing, faster.
    else if (!done && time > 0) time = Math.max(0, time - dt * 14);
    born = pen.still ? 9 : born + dt;
    near = pen.still ? 0 : clamp(near + (mouse ? dt : -dt) * 5, 0, 1);
    if (running) grow(clamp(time / ROUNDS, 0, 1));
    const step = w / COLUMNS, tall = h / ROWS, full = Math.min(step, tall) - 2.5;
    when.forEach((at, i) => {
      const x = (i % COLUMNS) * step, y = Math.floor(i / COLUMNS) * tall;
      // The first labels drop in from left to right.
      const p = at === 0 ? smooth(0, 0.35, born - 0.15 - (x / w) * 0.9 - (y / h) * 0.2) : clamp((time - at) * 2.2, 0, 1);
      const rest = Math.max(1.5, full * 0.22);
      let size = p ? rest + (full - rest) * p + full * 0.45 * Math.sin(Math.PI * p) : rest;
      // Squares swell a little around the pointer.
      if (near && last) size += near * (p ? 4 : 7) * Math.exp(-((x + step / 2 - last[0]) ** 2 + (y + tall / 2 - last[1]) ** 2) / 1800);
      ctx.fillStyle = at === 0 ? ink : p ? accent : muted;
      ctx.globalAlpha = p ? 1 : 0.55;
      ctx.fillRect(x + (step - size) / 2, y + (tall - size) / 2, size, size);
    });
    if (!running) return born < 1.8 || near > 0 || (!done && time > 0);
    if (Math.floor(time) > round && round < ROUNDS) void play("note", round++);
    if (time < ROUNDS + 0.5) return true;
    finish();
    return false;
  });
  const finish = () => {
    running = false;
    done = true;
    time = ROUNDS + 1;
    grow(1);
    tell.textContent = "Blue labels came from the model. It skipped the ones it doubted.";
    button.textContent = "Start over";
  };

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    last = mouse = [event.clientX - box.left, event.clientY - box.top];
    wake();
  });
  canvas.addEventListener("pointerleave", () => { mouse = undefined; });

  return {
    act() {
      if (running) return;
      if (done) {
        done = false;
        round = 0;
        if (pen.still) time = 0;
        tell.textContent = "One column per disease. A fifth of the images has a label.";
        button.textContent = "Label the rest";
        void play("place");
      } else if (pen.still) finish();
      else {
        running = true;
        time = round = 0;
        tell.textContent = "Surest first. Each round trains on the labels so far.";
        void play("servo", 1);
      }
      wake();
    },
    stop,
  };
}
