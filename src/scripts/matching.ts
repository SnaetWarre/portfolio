// Which video did this measurement come from? A small version of the search: made
// up frames, but the scores are computed for real. A coarse pass looks at every
// third frame of every video, then a fine pass checks around the best one.
import { at, smooth } from "./shared";
import { corners, fan, hash, sketch, stamp, FAN, type Demo, type Pen } from "./sketch";
import { play } from "./sound";
import { advance } from "./spring";

// Frames are compared at half size and drawn in full.
const VIDEOS = 4, GX = FAN.w / 2, GY = FAN.h / 2;
const COARSE = 0.13, FINE = 0.6;
const picture = (video: number, phase: number, noise = 0, w = FAN.w, h = FAN.h) => {
  // A chamber that fills and empties; each video looks from another angle.
  const size = 0.2 + 0.075 * Math.sin(phase) + 0.02 * video;
  const cx = [-0.18, 0.16, 0.02, -0.05][video], cy = [0.48, 0.55, 0.62, 0.42][video];
  return fan((u, v, r, angle) => {
    const wall = Math.hypot((u - cx) * (0.9 + 0.12 * video), (v - cy) * (0.75 + 0.1 * video)) - size;
    const grain = (at: number) => hash(Math.round(u * 40) * 31 + Math.round(v * 40) * 57 + at);
    const p = wall < 0 ? 0.06 : wall < 0.09 ? 0.95 : 0.42 + 0.16 * Math.sin(r * 26 + video * 2 + angle * 5) + 0.2 * grain(video * 101);
    return Math.max(0, p + (grain(phase * 9 + 7) - 0.5) * noise);
  }, w, h);
};

export function start(canvas: HTMLCanvasElement, root: HTMLElement): Demo {
  const tell = root.querySelector<HTMLElement>("[data-say]")!;
  let count = 0, frames: number[][][] = [], source = [2, 7], query: number[] = [], sharp: number[] = [];
  let scores: (number | undefined)[][] = [], plan: [number, number][] = [], checked = 0, best: [number, number] | undefined, coarse = 0;
  // Seconds since it was found, the box that hops from frame to frame, and the
  // grey line that comes after it.
  let clock = 0, since = 0, next: [number, number][] = [];
  const probe = [at(0), at(0)], trail = [at(0), at(0)];
  let grown: { x: number; v: number }[][] = [];

  const score = (a: number[], b: number[]) => {
    let gap = 0, n = 0;
    a.forEach((v, i) => {
      if (v < 0) return;
      gap += Math.abs(v - b[i]);
      n++;
    });
    return Math.max(0, 1 - (gap / n) * 2.5);
  };
  const phaseOf = (f: number) => (f / count) * Math.PI * 2 * 0.92;
  const top = () => {
    let winner: [number, number] = [0, 0];
    scores.forEach((row, v) => row.forEach((s, f) => {
      if ((s ?? -1) > (scores[winner[0]][winner[1]] ?? -1)) winner = [v, f];
    }));
    return winner;
  };
  const begin = (video: number, frame: number) => {
    source = [video, frame];
    query = picture(video, phaseOf(frame), 0.3, GX, GY);
    sharp = picture(video, phaseOf(frame), 0.3);
    ghost.width = ghost.height = 256;
    const paint = ghost.getContext("2d")!;
    paint.fillStyle = pen.accent;
    stamp(paint, sharp, 0, 0, 256);
    grown = frames.map((row) => row.map(() => at(0)));
    scores = frames.map((row) => row.map(() => undefined));
    plan = frames.flatMap((row, v) => row.flatMap((_, f): [number, number][] => (f % 3 === 1 ? [[v, f]] : [])));
    coarse = plan.length;
    checked = clock = since = 0;
    best = undefined;
    if (pen.still) while (!best) check();
    wake();
  };
  /** Compare the next frame. */
  const check = () => {
    if (checked === plan.length) {
      if (checked === coarse) {
        const [v, f] = top();
        for (const near of [f - 1, f + 1]) if (frames[v][near]) plan.push([v, near]);
      } else {
        best = top();
        const [bv, bf] = best;
        next = plan.filter(([v, f]) => v !== bv || f !== bf).sort((a, b) => scores[b[0]][b[1]]! - scores[a[0]][a[1]]!).slice(0, 2);
        tell.textContent = `Found it: video ${best[0] + 1}, frame ${best[1] + 1}. ${plan.length} of ${VIDEOS * count} frames checked.`;
        if (asked) void play("latch", 1);
        return;
      }
    }
    const [v, f] = plan[checked++];
    scores[v][f] = score(query, frames[v][f]);
    tell.textContent = checked <= coarse ? "Coarse pass: every third frame of every video." : "Fine pass: around the best one.";
  };
  let asked = false;
  const ghost = document.createElement("canvas");

  /* ---- where things go ---- */
  let unit = 0, rowH = 0, left = 0, big = 0, small = false;
  const place = (v: number, f: number) => [left + f * unit, (small ? big + 34 : 0) + 22 + v * rowH];
  let film: HTMLCanvasElement | undefined, version = 0;
  const lay = (pen: Pen) => {
    small = pen.w < 640;
    const fit = small ? 7 : pen.w < 760 ? 8 : 10;
    big = small ? 118 : Math.min(pen.w * 0.24, 260);
    left = small ? 0 : big + 90;
    unit = (pen.w - left) / fit;
    rowH = (pen.h - 8 - (small ? big + 34 : 0)) / VIDEOS;
    if (fit !== count) {
      count = fit;
      frames = Array.from({ length: VIDEOS }, (_, v) => Array.from({ length: count }, (_, f) => picture(v, phaseOf(f), 0.12, GX, GY)));
      begin(2, Math.floor(count * 0.6));
    }
    // The film strips never change, so they are drawn once.
    film = document.createElement("canvas");
    film.width = pen.w * 2;
    film.height = pen.h * 2;
    const ink = film.getContext("2d")!;
    ink.scale(2, 2);
    ink.fillStyle = pen.ink;
    frames.forEach((row, v) => row.forEach((_, f) => {
      const [x, y] = place(v, f);
      stamp(ink, picture(v, phaseOf(f), 0.12), x + 3, y, unit - 6);
    }));
    version = pen.version;
  };
  /** From the measurement, along the gap under a row, up to one of its frames. */
  const route = ([v, f]: [number, number], rank: number, tall: number, from: number): [number, number][] => {
    const [x, y] = place(v, f), rail = y + tall + 15 + rank * 4, turn = big + 46 - rank * 7, end = x + unit / 2 + rank * 5;
    return [[big + 6, from + rank * 6], [turn, from + rank * 6], [turn, rail], [end, rail], [end, y + tall + 11]];
  };
  const trace = (ctx: CanvasRenderingContext2D, path: [number, number][], part: number) => {
    const long = length(path);
    ctx.setLineDash([long * part, long * 2]);
    ctx.beginPath();
    ctx.moveTo(...path[0]);
    for (let i = 1; i < path.length - 1; i++) ctx.arcTo(...path[i], ...path[i + 1], i === 3 ? 3 : 8);
    ctx.lineTo(...path[path.length - 1]);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const length = (path: [number, number][]) => path.slice(1).reduce((sum, [x, y], i) => sum + Math.abs(x - path[i][0]) + Math.abs(y - path[i][1]), 0);
  /** The point a part of the way along. */
  const along = (path: [number, number][], part: number) => {
    let rest = length(path) * part;
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i], leg = Math.abs(bx - ax) + Math.abs(by - ay);
      if (rest <= leg) return [ax + ((bx - ax) * rest) / leg, ay + ((by - ay) * rest) / leg];
      rest -= leg;
    }
    return path[path.length - 1];
  };

  const { pen, wake, stop } = sketch(canvas, (pen, dt) => {
    const { ctx, ink, muted, line, accent } = pen;
    if (version !== pen.version) lay(pen);
    clock += dt;
    const pause = () => (checked < coarse ? COARSE : FINE);
    while (!best && clock > pause()) {
      clock -= pause();
      check();
    }
    if (best) since = pen.still ? 9 : since + dt;
    const tall = (unit - 6) * (GY / GX), qh = big * (GY / GX), qy = small ? 22 : (pen.h - qh) / 2, from = qy + qh / 2;

    // Once found, the measurement plays the video it was taken from.
    const found = best?.[1] ?? 0, playing = !!best && !pen.still && since > 1.4;
    const now = playing ? (found + (since - 1.4) * count * 0.42) % count : found;
    const away = Math.min(Math.abs(now - found), count - Math.abs(now - found));
    ctx.fillStyle = muted;
    ctx.fillText(playing ? `video ${best![0] + 1}` : "measurement", 0, qy - 9);
    ctx.fillStyle = ink;
    stamp(ctx, playing ? picture(best![0], phaseOf(now), 0.2) : sharp, 8, qy + 6, big - 16);
    // The two callipers someone placed by hand, on that one frame.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 1 - smooth(0.4, 1.4, away);
    const [mx, my, arm] = [8 + (big - 16) * 0.5, qy + 6 + qh * 0.55, big * 0.13];
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(mx - arm, my - arm * 0.6);
    ctx.lineTo(mx + arm, my + arm * 0.6);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx + s * arm - 4, my + s * arm * 0.6);
      ctx.lineTo(mx + s * arm + 4, my + s * arm * 0.6);
      ctx.moveTo(mx + s * arm, my + s * arm * 0.6 - 4);
      ctx.lineTo(mx + s * arm, my + s * arm * 0.6 + 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    corners(ctx, 0, qy, big, qh + 4);

    for (let v = 0; v < VIDEOS; v++) {
      const [x, y] = place(v, 0), dim = best && best[0] !== v ? 1 - 0.6 * smooth(0.2, 1.2, since) : 1;
      ctx.globalAlpha = dim;
      ctx.drawImage(film!, x * 2, (y - 3) * 2, unit * count * 2, (tall + 6) * 2, x, y - 3, unit * count, tall + 6);
      ctx.fillStyle = muted;
      ctx.fillText(`video ${v + 1}`, x + 3, y - 8);
      ctx.strokeStyle = line;
      ctx.strokeRect(x + 0.5, y - 3.5, unit * count - 1, tall + 6);
      scores[v].forEach((s, f) => {
        if (s === undefined) return;
        const [fx, fy] = place(v, f), won = best?.[0] === v && best[1] === f, bar = grown[v][f];
        if (pen.still) bar.x = s;
        else advance(bar, s, dt, 0.6);
        ctx.fillStyle = won ? accent : ink;
        ctx.globalAlpha = won ? 1 : 0.7 * dim;
        // Under each frame it looked at: how alike they are.
        ctx.fillRect(fx + 3, fy + tall + 6, Math.max(2, (unit - 6) * bar.x), 3);
      });
      ctx.globalAlpha = 1;
    }

    // The box hops to the frame being compared, with a copy of the measurement in it.
    const [v, f] = best ?? plan[Math.max(0, checked - 1)], goal = place(v, f);
    [probe, trail].forEach((point, slow) => point.forEach((s, i) => {
      if (pen.still || !s.x) s.x = goal[i];
      else advance(s, goal[i], dt, slow ? 1.5 : checked <= coarse ? 0.2 : 0.42);
    }));
    const [x, y] = probe.map((s) => s.x), fade = best ? 1 - smooth(0.1, 0.7, since) : 1;
    ctx.globalAlpha = 0.8 * fade;
    ctx.drawImage(ghost, 0, 0, 256, 256, x + 3, y, unit - 6, unit - 6);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = best ? 2 : 1;
    corners(ctx, x - 1, y - 5, unit + 2, tall + 9);
    if (playing) {
      const [px, py] = place(best![0], now);
      ctx.fillStyle = accent;
      ctx.fillRect(Math.min(px + unit / 2, left + unit * count - 2), py - 3, 1.5, tall + 6);
    }
    if (small) return true;

    // While it searches: a quick blue line, and a grey one that takes its time.
    if (fade > 0) for (const [point, colour, width] of [[trail, muted, 1], [probe, accent, 1.5]] as const) {
      const ax = big + 6, bx = point[0].x - 3, by = point[1].x + tall / 2, bend = (bx - ax) / 2;
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.globalAlpha = 0.75 * fade;
      ctx.beginPath();
      ctx.moveTo(ax, from);
      ctx.bezierCurveTo(ax + bend, from, bx - bend, by, bx, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!best) return true;
    // Then the way back to where it came from, with the two next best in grey.
    next.forEach((one, i) => {
      ctx.strokeStyle = muted;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.6;
      trace(ctx, route(one, i + 1, tall, from), smooth(0.5, 2.6 + i * 0.5, since));
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ctx.fillStyle = accent;
    ctx.lineWidth = 1.5;
    const path = route(best, 0, tall, from), drawn = smooth(0.15, 1.5, since);
    trace(ctx, path, drawn);
    const [tx, ty] = along(path, drawn);
    ctx.fillRect(tx - 3, ty - 3, 6, 6);
    if (playing) for (const shift of [0, 0.5]) {
      const [dx, dy] = along(path, (since * 0.28 + shift) % 1);
      ctx.fillRect(dx - 2, dy - 2, 4, 4);
    }
    return true;
  });

  const under = (event: MouseEvent): [number, number] | undefined => {
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const f = Math.floor((x - left) / unit), v = Math.floor((y - place(0, 0)[1] + 10) / rowH);
    return frames[v]?.[f] && x >= left ? [v, f] : undefined;
  };
  canvas.addEventListener("pointermove", (event) => { canvas.style.cursor = under(event) ? "pointer" : ""; });
  const search = (v: number, f: number) => {
    asked = true;
    void play("servo", 1);
    begin(v, f);
  };
  canvas.addEventListener("click", (event) => {
    const hit = under(event);
    if (hit) search(hit[0], hit[1]);
  });

  return {
    act() {
      // Somewhere else than last time.
      const v = (source[0] + 1 + Math.floor(Math.random() * (VIDEOS - 1))) % VIDEOS;
      search(v, Math.floor(Math.random() * count));
    },
    stop,
  };
}
