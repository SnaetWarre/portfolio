// A sack line seen from above. A camera checks each seam and label, and a pusher
// takes the bad ones off the belt. Break one and see it get caught.
import { at, clamp, smooth } from "./shared";
import { corners, sketch, type Demo, type Pen } from "./sketch";
import { play } from "./sound";
import { advance, type Spring } from "./spring";

type Fault = "seam" | "label";
interface Sack {
  x: number;
  /** How far the pusher has it, from the belt to the end of the chute. */
  off: Spring;
  fault?: Fault;
  /** Broken by the visitor, so its catch makes a sound. */
  mine: boolean;
  /** Seconds since the camera saw it, or -1. */
  seen: number;
}

export function start(canvas: HTMLCanvasElement, root: HTMLElement): Demo {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-fault]")];
  const tell = root.querySelector<HTMLElement>("[data-say]")!;
  let mode: Fault = "seam", passed = 0, rejected = 0, made = 0, push = 1, scale = 1;
  let sacks: Sack[] = [];
  // Everything below is in units of the drawing, about 900 across on a desktop.
  const LONG = 55, DEEP = 37, PITCH = 188, SPEED = 74, BELT = 58;
  const width = () => pen.w / scale, camera = () => width() * 0.4, pusher = () => width() * 0.76;

  const make = (x: number): Sack => {
    made++;
    return { x, off: at(0), mine: false, seen: -1, fault: made % 5 === 3 ? (made % 2 ? "seam" : "label") : undefined };
  };

  /** Dots of a sack from above, lit from the top left. */
  const dots: [x: number, y: number, alpha: number][] = [];
  for (let x = -LONG; x <= LONG; x += 4.2) for (let y = -DEEP; y <= DEEP; y += 4.2) {
    const u = x / LONG, v = y / DEEP;
    // Filled sacks pull in along the sides, so the corners stick out.
    if (Math.abs(v) > 0.86 + 0.14 * u * u || Math.abs(u) > 0.93 + 0.07 * v * v) continue;
    const slope = -0.5 * u ** 3 - 0.8 * v ** 3;
    dots.push([x, y, clamp(0.42 + 0.5 * slope, 0.14, 0.95)]);
  }
  const drawSack = ({ ctx, ink, paper }: Pen, sack: Sack, alpha: number) => {
    ctx.fillStyle = paper;
    ctx.globalAlpha = 1;
    ctx.fillRect(-LONG * 0.95, -DEEP * 0.9, LONG * 1.9, DEEP * 1.8);
    ctx.fillStyle = ink;
    const open = sack.fault === "seam";
    for (const [x, y, a] of dots) {
      // An open seam leaves a ragged mouth at the leading end.
      if (open && x > LONG * 0.62 + 5 * Math.sin(y * 0.9) + (y / DEEP) ** 2 * 26) continue;
      ctx.globalAlpha = a * alpha;
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    ctx.strokeStyle = ink;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.5;
    // The stitches.
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    if (open) {
      ctx.moveTo(LONG * 0.84, -DEEP * 0.86);
      ctx.lineTo(LONG * 0.84, -DEEP * 0.56);
      ctx.moveTo(LONG * 0.84, DEEP * 0.62);
      ctx.lineTo(LONG * 0.84, DEEP * 0.86);
    } else {
      ctx.moveTo(LONG * 0.84, -DEEP * 0.86);
      ctx.lineTo(LONG * 0.84, DEEP * 0.86);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (open) {
      // The cord that came loose.
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(LONG * 0.84, -DEEP * 0.56);
      ctx.bezierCurveTo(LONG * 1.25, -DEEP * 0.5, LONG * 0.9, DEEP * 0.1, LONG * 1.22, DEEP * 0.3);
      ctx.stroke();
    }
    if (sack.fault === "label") return;
    ctx.fillStyle = paper;
    ctx.fillRect(-34, -17, 44, 34);
    ctx.lineWidth = 1;
    ctx.strokeRect(-34, -17, 44, 34);
    ctx.fillStyle = ink;
    ctx.fillRect(-29, -11, 26, 4);
    ctx.fillRect(-29, -3, 18, 2);
    for (let i = 0; i < 9; i++) ctx.fillRect(-29 + i * 3.6, 4, i % 3 ? 1 : 2, 8);
  };

  const { pen, wake, stop } = sketch(canvas, (pen, dt) => {
    const { ctx, ink, muted, line, accent, w, h } = pen;
    scale = clamp(w / 900, 0.55, 1.25);
    const W = width(), H = h / scale, mid = H * 0.42, cam = camera(), gate = pusher();
    if (!sacks.length) for (let x = W + PITCH / 2; x > -PITCH; x -= PITCH) sacks.unshift(make(x));
    ctx.scale(scale, scale);
    ctx.font = `${12 / scale}px "OpenMono", ui-monospace, monospace`;
    const say = (text: string, x: number, y: number, colour = muted) => {
      ctx.fillStyle = colour;
      ctx.fillText(text, x, y);
    };

    // The belt, its ribs, and the chute.
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, mid - BELT);
    ctx.lineTo(W, mid - BELT);
    ctx.moveTo(0, mid + BELT);
    ctx.lineTo(gate - 74, mid + BELT);
    ctx.lineTo(gate - 74, H);
    ctx.moveTo(gate + 74, H);
    ctx.lineTo(gate + 74, mid + BELT);
    ctx.lineTo(W, mid + BELT);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.16;
    const travel = sacks[0].x;
    for (let x = ((travel % 23.5) + 23.5) % 23.5; x < W; x += 23.5) for (let y = -BELT + 8; y < BELT; y += 10) ctx.fillRect(x, mid + y, 1.5, 1.5);
    ctx.globalAlpha = 1;

    // Move everything along.
    for (const sack of sacks) {
      const taken = sack.off.x > 0.01 || (sack.fault && sack.seen >= 0 && sack.x >= gate);
      if (taken) {
        if (sack.off.x === 0) {
          push = 0;
          rejected++;
          if (sack.mine) void play("place");
        }
        advance(sack.off, 1, dt, 0.75);
      } else sack.x += SPEED * dt;
      if (sack.seen >= 0) sack.seen += dt;
      else if (sack.x >= cam) {
        sack.seen = 0;
        if (sack.mine) void play("latch", sack.fault ? -1 : 1);
      }
    }
    push = Math.min(1, push + dt / 0.9);
    const gone = sacks.filter((s) => s.x > W + LONG * 1.4 || s.off.x > 0.97);
    passed += gone.filter((s) => s.off.x === 0).length;
    sacks = sacks.filter((s) => !gone.includes(s));
    while (sacks[0].x > PITCH * 0.3) sacks.unshift(make(sacks[0].x - PITCH));

    // The camera, a bar of light across the belt.
    const busy = sacks.some((s) => Math.abs(s.x - cam) < LONG);
    ctx.strokeStyle = busy ? accent : muted;
    ctx.setLineDash(busy ? [] : [2, 4]);
    ctx.beginPath();
    ctx.moveTo(cam, mid - BELT - 10);
    ctx.lineTo(cam, mid + BELT + 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeRect(cam - 19, mid - BELT - 28, 38, 18);
    ctx.beginPath();
    ctx.arc(cam, mid - BELT - 19, 4.5, 0, 7);
    ctx.stroke();
    say("camera", cam + 28, mid - BELT - 15);

    for (const sack of sacks) {
      const y = mid + sack.off.x * (H - mid + 20);
      ctx.save();
      ctx.translate(sack.x, y);
      ctx.rotate(sack.off.x * 0.16);
      drawSack(pen, sack, 1 - smooth(0.55, 1, sack.off.x));
      ctx.restore();
      if (sack.seen < 0 || sack.off.x > 0.5) continue;
      // The box closes in on what the camera noticed.
      const p = pen.still ? 1 : smooth(0, 0.45, sack.seen), bad = sack.fault;
      const to = bad === "seam" ? [LONG * 0.42, -DEEP * 0.9, LONG * 0.8, DEEP * 1.8] : bad ? [-40, -23, 56, 46] : [-LONG - 5, -DEEP - 5, LONG * 2 + 10, DEEP * 2 + 10];
      const from = [-LONG - 16, -DEEP - 14, LONG * 2 + 32, DEEP * 2 + 28];
      const [bx, by, bw, bh] = from.map((v, i) => v + (to[i] - v) * p);
      ctx.strokeStyle = bad ? accent : ink;
      ctx.lineWidth = bad ? 2 : 1;
      ctx.globalAlpha = p * (1 - smooth(0.2, 0.5, sack.off.x)) * (bad ? 1 : 0.6);
      corners(ctx, sack.x + bx, y + by, bw, bh);
      if (p > 0.5) say(bad === "seam" ? "open seam" : bad ? "no label" : "ok", sack.x - LONG, mid + BELT + 18, bad ? accent : muted);
      ctx.globalAlpha = 1;
    }

    // The pusher.
    const reach = Math.sin(Math.PI * smooth(0, 1, push)) * 74, tip = mid - BELT - 8 + reach;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(gate - 13, mid - BELT - 52, 26, 34);
    for (const x of [-4, 4]) {
      ctx.beginPath();
      ctx.moveTo(gate + x, mid - BELT - 18);
      ctx.lineTo(gate + x, tip);
      ctx.stroke();
    }
    ctx.fillStyle = push < 1 ? accent : ink;
    ctx.fillRect(gate - 36, tip, 72, 5);
    say("pusher", gate + 22, mid - BELT - 32);
    say(`${passed} passed`, 0, H - 22);
    say(`${rejected} rejected`, 0, H - 4, rejected ? accent : muted);
    ctx.strokeStyle = line;
    return true;
  });

  /** Break a sack that hasn't been checked, or mend it again. */
  const toggle = (sack: Sack | undefined) => {
    if (!sack) return;
    if (sack.seen >= 0) {
      tell.textContent = "That one is already checked. Try one before the camera.";
      return void play("tick");
    }
    sack.fault = sack.fault === mode ? undefined : mode;
    sack.mine = true;
    tell.textContent = !sack.fault ? "Mended. It will pass." : mode === "seam" ? "Seam open. The camera has to catch it." : "Label gone. The camera has to catch it.";
    void play("grip");
    if (pen.still) {
      // Without motion, go straight to what the camera makes of it.
      const by = camera() + LONG - sack.x;
      for (const one of sacks) if ((one.x += by) >= camera()) one.seen = 1;
      sacks = sacks.filter((one) => !one.fault || one.x < pusher());
    }
    wake();
  };
  const under = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect(), x = (event.clientX - box.left) / scale, y = (event.clientY - box.top) / scale;
    const mid = (pen.h / scale) * 0.42;
    return Math.abs(y - mid) > BELT ? undefined : sacks.find((s) => s.off.x === 0 && Math.abs(s.x - x) < LONG + 8);
  };
  canvas.addEventListener("pointermove", (event) => { canvas.style.cursor = under(event) ? "pointer" : ""; });
  canvas.addEventListener("click", (event) => toggle(under(event as PointerEvent)));
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    mode = tab.dataset.fault as Fault;
    for (const other of tabs) other.setAttribute("aria-pressed", String(other === tab));
    tell.textContent = mode === "seam" ? "Click a sack to open its seam." : "Click a sack to take off its label.";
  }));

  return {
    act: () => toggle(sacks.filter((s) => s.seen < 0 && !s.fault).at(-1)),
    stop,
  };
}
