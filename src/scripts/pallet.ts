// The robot cell as a point cloud. World units are metres: x right, y away from
// the viewer, z up, origin at the pallet centre on the floor. The robot stands
// at +x. Every sack is one spring, and so is every number of the detection box,
// so a new choice halfway through a move just bends the motion.
import { at, clamp, found, robotView, smooth, type Cell, type Wave } from "./shared";
import { advance, reducedMotion, type Spring } from "./spring";

interface Bag {
  z0: number;
  h: number;
  cx: number;
  cy: number;
  hw: number;
  hd: number;
  yaw: number;
  /** Where it is on its way out: 0 on the stack, 1 lifted, 3 carried off. */
  way: Spring;
  goal: number;
  /** Direction it leaves in or comes from. */
  heading: number;
  dx: number;
  dy: number;
  lift: number;
  fade: number;
  /** 0 resting, 1 moving, 2 gone. Decides which points are hidden. */
  phase: number;
  /** A sack beside the pallet, one for each secret found. */
  extra: boolean;
}

type Vec = [number, number, number];

// The grasp frame uses the robotics colour convention: x red, y green, z blue.
const AXIS_COLORS = { x: "#e5484d", y: "#30a46c", z: "#3e63dd" };

// A 1.2 by 1.0 m pallet with four layers of 25 kg sacks in the usual
// five-sack interlocking pattern, mirrored on every other layer.
const PALLET_H = 0.144, BAG_H = 0.13, LAYER_PITCH = 0.122, LAYERS = 4;
const GRID = 0.018, CORNER = 0.05, ROUND = 0.07;
const SCAN = 1.3, LEVELS = 12;

// Height colours for the robot view: blue at the floor, amber on top.
const HEIGHTS = 8, HEIGHT_TOP = 0.75, SHADES = 4;
const RAMP = [[62, 99, 221], [18, 165, 181], [48, 164, 108], [214, 150, 20]];
const HEIGHT_COLOURS = Array.from({ length: HEIGHTS }, (_, bin) => {
  const p = (bin / (HEIGHTS - 1)) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(p));
  return `rgb(${RAMP[i].map((v, c) => Math.round(v + (RAMP[i + 1][c] - v) * (p - i))).join(" ")})`;
});

export interface Gestures {
  tap(): void;
  hold(): void;
  release(): void;
}

export function startScene(scene: HTMLElement, gestures: Gestures): Cell {
  const canvas = scene.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const root = document.documentElement;
  const still = reducedMotion();
  const darkScheme = matchMedia("(prefers-color-scheme: dark)");
  const part = (name: string) => document.querySelector<HTMLElement>(`[data-${name}]`)!;
  const statusEl = part("status"), hintEl = part("hint");
  const out = { x: part("x"), y: part("y"), z: part("z"), yaw: part("yaw") };

  // Seeded, so the stack looks the same on every visit.
  let seed = 20261204;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const bags: Bag[] = [];
  const addBag = (x: number, y: number, z0: number, w: number, d: number, extra = false) => {
    bags.push({
      z0,
      h: BAG_H,
      cx: x + (rand() - 0.5) * 0.024,
      cy: y + (rand() - 0.5) * 0.024,
      hw: w / 2 - 0.02,
      hd: d / 2 - 0.02,
      yaw: (rand() - 0.5) * 0.08,
      way: at(0), goal: 0, heading: 0, dx: 0, dy: 0, lift: 0, fade: 1, phase: 0,
      extra,
    });
  };
  for (let layer = 0; layer < LAYERS; layer++) {
    const flip = layer % 2 ? -1 : 1, z0 = PALLET_H + layer * LAYER_PITCH;
    for (const x of [-0.4, 0, 0.4]) addBag(x, -0.2 * flip, z0, 0.4, 0.6);
    for (const x of [-0.3, 0.3]) addBag(x, 0.3 * flip, z0, 0.6, 0.4);
  }
  // Picking order: top layer first, then the side nearest the robot.
  const order = bags.map((_, i) => i).sort((i, j) => {
    const a = bags[i], b = bags[j];
    if (a.z0 !== b.z0) return b.z0 - a.z0;
    return Math.abs(a.cx - b.cx) > 0.05 ? b.cx - a.cx : a.cy - b.cy;
  });
  // Found secrets pile up on the floor beside the pallet. The rest wait out of sight.
  const pile = [[-0.31, 0], [0.31, 0], [-0.31, 1], [0.31, 1], [0, 2]].map(([y, layer], i) => {
    addBag(-0.88, y, layer * LAYER_PITCH, 0.4, 0.6, true);
    const bag = bags[bags.length - 1], goal = i < found() ? 0 : 3;
    return Object.assign(bag, { goal, way: at(goal), phase: goal ? 2 : 0, heading: Math.PI });
  });
  // Step back a little to fit them in.
  const back = at(found() ? 0.95 : 0);

  const inside = (b: Bag, x: number, y: number) => {
    const dx = x - b.cx, dy = y - b.cy, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return Math.abs(dx * c + dy * s) <= b.hw && Math.abs(-dx * s + dy * c) <= b.hd;
  };
  const bagAt = (z0: number, x: number, y: number, except: number) =>
    bags.findIndex((b, i) => i !== except && b.z0 === z0 && inside(b, x, y));
  const coversAbove = (z0: number, x: number, y: number) => {
    const list: number[] = [];
    bags.forEach((b, i) => {
      if (b.z0 > z0 && inside(b, x, y)) list.push(i);
    });
    return list;
  };

  const lightLength = Math.hypot(0.35, -0.55, 0.76);
  const light = [0.35 / lightLength, -0.55 / lightLength, 0.76 / lightLength];
  const shadeOf = (nx: number, ny: number, nz: number) =>
    0.28 + 0.72 * Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);

  // Points: position, shade, owner (sack index, -1 pallet, -2 floor) and up
  // to four sacks that hide the point while they sit on the stack.
  const P = { x: [] as number[], y: [] as number[], z: [] as number[], s: [] as number[], owner: [] as number[], covers: [] as number[][] };
  const add = (x: number, y: number, z: number, s: number, owner: number, covers: number[] = []) => {
    P.x.push(x); P.y.push(y); P.z.push(z); P.s.push(s); P.owner.push(owner); P.covers.push(covers);
  };

  // Distance from a local point to the edge of the sack's rounded footprint.
  const edgeDistance = (b: Bag, lx: number, ly: number) => {
    const qx = Math.abs(lx) - (b.hw - CORNER), qy = Math.abs(ly) - (b.hd - CORNER);
    return CORNER - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
  };
  // A pillow: upright sides curving into a gently domed top.
  const topZ = (b: Bag, lx: number, ly: number) => {
    const q = Math.min(1, Math.max(0, edgeDistance(b, lx, ly) / ROUND));
    const shoulder = Math.sqrt(1 - (1 - q) * (1 - q));
    const crown = Math.max(0, 1 - (lx / b.hw) ** 2) * Math.max(0, 1 - (ly / b.hd) ** 2);
    return b.z0 + b.h * (0.3 + 0.55 * shoulder + 0.15 * crown);
  };
  // Points around the rounded footprint, with their outward normals.
  const outline = (hw: number, hd: number) => {
    const pts: [number, number, number, number][] = [];
    const sides: [[number, number], [number, number], [number, number]][] = [
      [[-hw + CORNER, -hd], [hw - CORNER, -hd], [0, -1]],
      [[hw, -hd + CORNER], [hw, hd - CORNER], [1, 0]],
      [[hw - CORNER, hd], [-hw + CORNER, hd], [0, 1]],
      [[-hw, hd - CORNER], [-hw, -hd + CORNER], [-1, 0]],
    ];
    for (const [[x0, y0], [x1, y1], [nx, ny]] of sides) {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / GRID));
      for (let j = 0; j < n; j++) pts.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n, nx, ny]);
    }
    const arcs = [[hw - CORNER, -hd + CORNER, -Math.PI / 2], [hw - CORNER, hd - CORNER, 0], [-hw + CORNER, hd - CORNER, Math.PI / 2], [-hw + CORNER, -hd + CORNER, Math.PI]];
    for (const [cx, cy, a0] of arcs) {
      const n = Math.max(2, Math.round(((Math.PI / 2) * CORNER) / GRID));
      for (let j = 0; j < n; j++) {
        const a = a0 + ((Math.PI / 2) * j) / n;
        pts.push([cx + CORNER * Math.cos(a), cy + CORNER * Math.sin(a), Math.cos(a), Math.sin(a)]);
      }
    }
    return pts;
  };

  bags.forEach((b, i) => {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const toWorld = (lx: number, ly: number) => [b.cx + lx * c - ly * s, b.cy + lx * s + ly * c];
    const nu = Math.floor((2 * b.hw) / GRID), nv = Math.floor((2 * b.hd) / GRID);
    const u0 = -(nu * GRID) / 2, v0 = -(nv * GRID) / 2;
    for (let a = 0; a <= nu; a++) {
      for (let k = 0; k <= nv; k++) {
        const lx = u0 + a * GRID, ly = v0 + k * GRID;
        if (edgeDistance(b, lx, ly) < 0.002) continue;
        const e = 0.003;
        const dzdx = (topZ(b, lx + e, ly) - topZ(b, lx - e, ly)) / (2 * e);
        const dzdy = (topZ(b, lx, ly + e) - topZ(b, lx, ly - e)) / (2 * e);
        const nl = Math.hypot(dzdx, dzdy, 1);
        const nx = -dzdx / nl, ny = -dzdy / nl, nz = 1 / nl;
        const [x, y] = toWorld(lx, ly);
        add(x, y, topZ(b, lx, ly), shadeOf(nx * c - ny * s, nx * s + ny * c, nz), i, coversAbove(b.z0, x, y));
      }
    }
    // The upright sides, hidden while a neighbour in the same layer leans on them.
    for (const [lx, ly, nx, ny] of outline(b.hw, b.hd)) {
      const [x, y] = toWorld(lx, ly);
      const wnx = nx * c - ny * s, wny = nx * s + ny * c;
      const neighbour = bagAt(b.z0, x + wnx * 0.045, y + wny * 0.045, i);
      for (const r of [0.2, 0.5, 0.8]) {
        add(x, y, b.z0 + b.h * 0.3 * r, shadeOf(wnx, wny, 0.1), i, neighbour >= 0 ? [neighbour] : []);
      }
    }
  });

  // The pallet: deck boards on top, blocks between, boards underneath.
  const palletFace = (len: number, fixed: number, alongX: boolean, sign: number, blocks: number[]) => {
    for (let t = -len / 2; t <= len / 2 + 1e-6; t += GRID) {
      const zs = [0.008, 0.026, 0.118, 0.136];
      if (blocks.some((bc) => Math.abs(t - bc) < 0.07)) for (let z = 0.045; z < 0.105; z += GRID) zs.push(z);
      for (const z of zs) {
        add(alongX ? t : fixed, alongX ? fixed : t, z, shadeOf(alongX ? 0 : sign, alongX ? sign : 0, 0), -1);
      }
    }
  };
  palletFace(1.2, -0.5, true, -1, [-0.53, 0, 0.53]);
  palletFace(1.2, 0.5, true, 1, [-0.53, 0, 0.53]);
  palletFace(1.0, -0.6, false, -1, [-0.43, 0, 0.43]);
  palletFace(1.0, 0.6, false, 1, [-0.43, 0, 0.43]);
  for (const by of [-0.45, -0.225, 0, 0.225, 0.45]) {
    for (let x = -0.6; x <= 0.6 + 1e-6; x += GRID) {
      for (let y = by - 0.045; y <= by + 0.045 + 1e-6; y += GRID) {
        if (Math.abs(y) <= 0.5) add(x, y, PALLET_H, shadeOf(0, 0, 1), -1, coversAbove(0, x, y));
      }
    }
  }

  // The floor: a sparse grid that fades out with distance.
  for (let x = -1.6; x <= 1.6 + 1e-6; x += 0.1) {
    for (let y = -1.6; y <= 1.6 + 1e-6; y += 0.1) {
      const r = Math.hypot(x, y);
      if (r <= 1.6 && (Math.abs(x) >= 0.62 || Math.abs(y) >= 0.52)) add(x, y, 0, 1 - r / 1.6, -2);
    }
  }

  const N = P.x.length;
  const X = Float32Array.from(P.x), Y = Float32Array.from(P.y), Z = Float32Array.from(P.z);
  const S = Float32Array.from(P.s), OWNER = Int16Array.from(P.owner);
  const COVERS = new Int16Array(N * 4).fill(-1);
  P.covers.forEach((list, i) => list.forEach((c, j) => { COVERS[i * 4 + j] = c; }));

  // Which points the camera sees. Changes only when a sack starts or stops moving.
  const VISIBLE = new Uint8Array(N);
  const refreshVisibility = () => {
    for (let i = 0; i < N; i++) {
      const owner = OWNER[i];
      let seen = owner < 0 || bags[owner].phase < 2;
      for (let j = 0; seen && j < 4; j++) {
        const c = COVERS[i * 4 + j];
        if (c >= 0 && bags[c].phase === 0) seen = false;
      }
      VISIBLE[i] = seen ? 1 : 0;
    }
  };
  refreshVisibility();

  // Dots are drawn in batches by opacity, so the fill changes only a few times a frame.
  const makeBuckets = (length: number) => Array.from({ length }, () => ({ n: 0, xy: new Float32Array(N * 2) }));
  const buckets = makeBuckets(LEVELS * 2);
  // Coloured dots, by height and then opacity. Made once something needs colour.
  let tinted: ReturnType<typeof makeBuckets> | undefined;

  const view = { yaw: -0.62, pitch: at(0.6), dist: at(3.5), tz: 0.36 };
  const camera = { pitch: 0.6, dist: 3.5, turn: 0.085 };
  const turn = at(camera.turn);
  const waves: Wave[] = [];
  let centreX = 0, centreY = 0, spanX = 0, spanY = 0;
  let width = 0, height = 0, dpr = 1, ink = "";
  const readInk = () => {
    ink = `rgb(${getComputedStyle(root).getPropertyValue("--ink").trim()})`;
  };

  // The box around the chosen sack. Its springs are also what the readout shows.
  const box = { x: at(0), y: at(0), top: at(0.6), h: at(BAG_H), hw: at(0.2), hd: at(0.2), tilt: at(0), yaw: at(0) };
  let target = -1, spin = 0, clock = still ? SCAN : 0, appear = still ? 1 : 0;

  const fmt = (v: number, digits = 3) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
  const write = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  // Turn a sack's one number into a path: straight up, then off towards the robot.
  const settleBag = (b: Bag) => {
    const w = b.way.x, off = smooth(1.3, 3, w);
    b.lift = 0.13 * Math.min(1, w) + 0.55 * smooth(1, 3, w);
    b.dx = 0.75 * off * Math.cos(b.heading);
    b.dy = 0.75 * off * Math.sin(b.heading);
    b.fade = 1 - smooth(1.5, 2.8, w);
    return w > 2.9 ? 2 : w > 0.02 ? 1 : 0;
  };

  const update = (dt: number) => {
    clock += dt;
    if (!dragging) {
      // A flick keeps the pallet turning for a moment after you let go.
      view.yaw += dt * (turn.x + spin);
      spin *= Math.exp(-3.2 * dt);
    }
    advance(back, found() ? 0.95 : 0, dt, 1.1);
    advance(turn, camera.turn, dt, 0.9);
    advance(view.pitch, camera.pitch, dt, dragging ? 0.12 : 1.1);
    advance(view.dist, camera.dist, dt, 0.9);

    let changed = false;
    bags.forEach((b, i) => {
      // Sacks further from the chosen one follow a little later.
      const lag = b.extra ? 0 : Math.min(6, Math.abs(order.indexOf(i) - order.indexOf(target))) * 0.03;
      advance(b.way, b.goal, dt, cell.pace + lag);
      const phase = settleBag(b);
      changed ||= phase !== b.phase;
      b.phase = phase;
    });
    if (changed) refreshVisibility();

    if (clock > SCAN * 0.75) appear = Math.min(1, appear + dt * 4);
    if (target >= 0) {
      const b = bags[target], t = cell.pace * 0.75;
      const goals: [Spring, number][] = [
        [box.x, b.cx + b.dx], [box.y, b.cy + b.dy], [box.top, b.z0 + b.h + b.lift],
        [box.h, b.h], [box.hw, b.hw], [box.hd, b.hd], [box.tilt, b.yaw],
        [box.yaw, (b.hd > b.hw ? 90 : 0) + (b.yaw * 180) / Math.PI],
      ];
      for (const [spring, goal] of goals) advance(spring, goal, dt, t);
    }
    write(out.x, fmt(box.x.x));
    write(out.y, fmt(box.y.x));
    write(out.z, `${fmt(box.top.x)} m`);
    write(out.yaw, `${fmt(box.yaw.x, 1)}°`);
  };

  // Perspective projection for an orbiting camera aimed at the stack.
  let cosYaw = 1, sinYaw = 0, cosPitch = 1, sinPitch = 0, focal = 1;
  const project = (x: number, y: number, z: number, o: Vec): Vec => {
    const x1 = x * cosYaw + y * sinYaw, y1 = -x * sinYaw + y * cosYaw, z1 = z - view.tz;
    const depth = y1 * cosPitch - z1 * sinPitch + view.dist.x + back.x;
    o[0] = centreX + (focal * x1) / depth;
    o[1] = centreY - (focal * (y1 * sinPitch + z1 * cosPitch)) / depth;
    o[2] = depth;
    return o;
  };

  const tmp: Vec = [0, 0, 0];
  const drawPoints = () => {
    for (const bucket of buckets) bucket.n = 0;
    const scanning = clock < SCAN;
    const sweep = -1.7 + 3.4 * smooth(0, SCAN, clock);
    const colouring = cell.colourFrom < 9 || waves.length > 0 || found() > 0;
    if (colouring) {
      tinted ??= makeBuckets(HEIGHTS * SHADES);
      for (const bucket of tinted) bucket.n = 0;
    }
    for (let i = 0; i < N; i++) {
      if (!VISIBLE[i] || (scanning && X[i] > sweep)) continue;
      const owner = OWNER[i];
      let x = X[i], y = Y[i], z = Z[i], alpha, big = 0, extra = false;
      if (owner >= 0) {
        const b = bags[owner];
        x += b.dx;
        y += b.dy;
        z += b.lift;
        extra = b.extra;
        big = owner === target && !scanning ? 1 : 0;
        alpha = ((big ? 0.5 : 0.16) + 0.5 * S[i]) * b.fade;
      } else if (owner === -1) alpha = 0.2 + 0.4 * S[i];
      else alpha = 0.3 * S[i];
      // The scan line itself.
      if (scanning && sweep - X[i] < 0.035) {
        alpha = 1;
        big = 1;
      }
      project(x, y, z, tmp);
      alpha *= clamp(1.2 - (tmp[2] - view.dist.x - back.x + 0.9) * 0.42, 0.3, 1);
      if (alpha < 0.03) continue;
      let colour = extra || z >= cell.colourFrom;
      for (let j = 0; !colour && j < waves.length; j++) {
        const w = waves[j];
        colour = Math.abs(Math.hypot(x - w.x, y - w.y) - w.r) < w.width;
      }
      // Found sacks keep the site's blue, so they stand out in either view.
      const bin = extra ? 0 : clamp(Math.floor((z / HEIGHT_TOP) * HEIGHTS), 0, HEIGHTS - 1);
      const bucket = colour
        ? tinted![bin * SHADES + Math.min(SHADES - 1, Math.floor((alpha + 0.2) * SHADES))]
        : buckets[big * LEVELS + Math.min(LEVELS - 1, Math.floor(alpha * LEVELS))];
      bucket.xy[bucket.n++] = tmp[0];
      bucket.xy[bucket.n++] = tmp[1];
    }
    // Bigger dots on a bigger stage, so the pallet stays as dark.
    const scale = clamp(focal / 760, 1, 1.7);
    const fill = (bucket: (typeof buckets)[number], size: number) => {
      const s = size * scale, half = s / 2;
      for (let j = 0; j < bucket.n; j += 2) ctx.fillRect(bucket.xy[j] - half, bucket.xy[j + 1] - half, s, s);
    };
    ctx.fillStyle = ink;
    buckets.forEach((bucket, index) => {
      if (!bucket.n) return;
      ctx.globalAlpha = ((index % LEVELS) + 0.5) / LEVELS;
      fill(bucket, index >= LEVELS ? 1.75 : 1.3);
    });
    if (colouring) tinted!.forEach((bucket, index) => {
      if (!bucket.n) return;
      ctx.fillStyle = HEIGHT_COLOURS[Math.floor(index / SHADES)];
      ctx.globalAlpha = ((index % SHADES) + 1) / SHADES;
      fill(bucket, 1.6);
    });
    ctx.globalAlpha = 1;
  };

  // The detection: a 3D box around the sack, the line the gripper comes down
  // on, and the grasp frame.
  const drawTarget = () => {
    if (target < 0) return;
    const alpha = appear * bags[target].fade;
    if (alpha <= 0.01) return;
    const c = Math.cos(box.tilt.x), s = Math.sin(box.tilt.x), bx = box.x.x, by = box.y.x;
    const grow = 1 + 0.22 * (1 - appear), margin = 0.025;
    const hw = (box.hw.x + margin) * grow, hd = (box.hd.x + margin) * grow;
    const zb = box.top.x - box.h.x - 0.004, zt = box.top.x + 0.03;

    const corners: { sx: number; sy: number; sz: number; p: Vec }[] = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [0, 1]) {
      const lx = sx * hw, ly = sy * hd;
      corners.push({ sx, sy, sz, p: project(bx + lx * c - ly * s, by + lx * s + ly * c, sz ? zt : zb, [0, 0, 0]) });
    }
    const faint = new Path2D(), firm = new Path2D(), arm = 0.06;
    for (const a of corners) for (const q of corners) {
      const dx = a.sx < q.sx, dy = a.sy < q.sy, dz = a.sz < q.sz;
      if (Number(dx) + Number(dy) + Number(dz) !== 1 || a.sx > q.sx || a.sy > q.sy || a.sz > q.sz) continue;
      const f = Math.min(0.5, arm / (dx ? 2 * hw : dy ? 2 * hd : zt - zb));
      faint.moveTo(a.p[0], a.p[1]);
      faint.lineTo(q.p[0], q.p[1]);
      for (const [u, w] of [[a.p, q.p], [q.p, a.p]]) {
        firm.moveTo(u[0], u[1]);
        firm.lineTo(u[0] + (w[0] - u[0]) * f, u[1] + (w[1] - u[1]) * f);
      }
    }
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.globalAlpha = alpha * 0.22;
    ctx.stroke(faint);
    ctx.globalAlpha = alpha;
    ctx.stroke(firm);

    const top = box.top.x + 0.004;
    const origin = project(bx, by, top, [0, 0, 0]);
    const above = project(bx, by, top + 1.4, [0, 0, 0]);
    ctx.setLineDash([2, 4]);
    ctx.globalAlpha = alpha * 0.45;
    ctx.beginPath();
    ctx.moveTo(origin[0], origin[1]);
    ctx.lineTo(above[0], above[1]);
    ctx.stroke();
    ctx.setLineDash([]);

    // x along the sack's long side, z up.
    const length = 0.16 * appear;
    const heading = box.tilt.x + smooth(20, 70, box.yaw.x) * (Math.PI / 2);
    const long = [Math.cos(heading), Math.sin(heading)];
    const ends = {
      x: project(bx + long[0] * length, by + long[1] * length, top, [0, 0, 0]),
      y: project(bx - long[1] * length, by + long[0] * length, top, [0, 0, 0]),
      z: project(bx, by, top + length, [0, 0, 0]),
    };
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.75;
    ctx.lineCap = "round";
    for (const axis of ["z", "y", "x"] as const) {
      ctx.strokeStyle = AXIS_COLORS[axis];
      ctx.beginPath();
      ctx.moveTo(origin[0], origin[1]);
      ctx.lineTo(ends[axis][0], ends[axis][1]);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(origin[0], origin[1], 2.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    cosYaw = Math.cos(view.yaw);
    sinYaw = Math.sin(view.yaw);
    cosPitch = Math.cos(view.pitch.x);
    sinPitch = Math.sin(view.pitch.x);
    focal = Math.min(spanX, spanY * 1.2) * (width < 520 ? 2.05 : 1.8);
    drawPoints();
    drawTarget();
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    // Beside the text on a wide screen, above it on a small one.
    const wide = matchMedia("(min-width: 64rem)").matches;
    centreX = width * (wide ? 0.72 : 0.5);
    centreY = height * (wide ? 0.5 : 0.49);
    spanX = width * (wide ? 0.54 : 1);
    spanY = height * (wide ? 0.86 : 0.68);
    draw();
  };

  // Drag to orbit, tap to pick, press and hold to put the robot to work.
  let dragging = false, held = false, press = 0, travelled = 0, lastX = 0, lastY = 0, movedAt = 0;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button || dragging) return;
    dragging = true;
    held = false;
    travelled = spin = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    movedAt = event.timeStamp;
    canvas.setPointerCapture(event.pointerId);
    press = window.setTimeout(() => {
      held = true;
      gestures.hold();
    }, 450);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX, dy = event.clientY - lastY;
    travelled += Math.hypot(dx, dy);
    if (travelled > 8) clearTimeout(press);
    view.yaw -= dx * 0.008;
    camera.pitch = clamp(camera.pitch + dy * 0.005, 0.18, 1.25);
    spin = clamp((-dx * 0.008) / Math.max(0.008, (event.timeStamp - movedAt) / 1000), -7, 7);
    lastX = event.clientX;
    lastY = event.clientY;
    movedAt = event.timeStamp;
    if (still) {
      view.pitch.x = camera.pitch;
      draw();
    }
  });
  const letGo = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    clearTimeout(press);
    if (event.timeStamp - movedAt > 60) spin = 0;
    if (held) gestures.release();
    else if (travelled <= 8 && event.type === "pointerup") gestures.tap();
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  // A thumb wanders during a long hold. Don't let that become a scroll, or open
  // a phone's long-press menu.
  canvas.addEventListener("touchmove", (event) => {
    if (held) event.preventDefault();
  }, { passive: false });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  // Redraw in the new ink when the theme changes.
  const onTheme = () => {
    readInk();
    draw();
  };
  const themeObserver = new MutationObserver(onTheme);
  themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  darkScheme.addEventListener("change", onTheme);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  readInk();

  let raf = 0, last = 0, visible = true;
  const loop = (now: number) => {
    update(last ? Math.min(0.05, (now - last) / 1000) : 0);
    last = now;
    draw();
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  // Stop drawing while the scene is scrolled out of view.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf && !still) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  });
  visibilityObserver.observe(canvas);

  // Without motion every change is one step to its end state.
  const rest = () => {
    if (!still) return;
    for (const b of bags) b.way.x = b.goal;
    update(60);
    update(60);
    draw();
  };

  const cell: Cell = {
    sacks: order.length,
    waves,
    camera,
    pace: 0.6,
    colourFrom: robotView() ? -9 : 9,
    bump(zoom, twist) {
      view.dist.v -= zoom;
      turn.v += twist;
    },
    select(index) {
      order.forEach((i, k) => {
        bags[i].goal = k < index ? 3 : k === index ? 1 : 0;
        bags[i].heading = 0;
      });
      target = order[index] ?? -1;
      rest();
    },
    place(index, from) {
      const b = bags[order[index]];
      b.heading = from;
      b.goal = 0;
      target = order[index];
    },
    reward() {
      pile.slice(0, found()).forEach((b) => { b.goal = 0; });
      rest();
    },
    spot: (index) => ({ x: bags[order[index]].cx, y: bags[order[index]].cy }),
    say(status, hint = "") {
      write(statusEl, status);
      write(hintEl, hint);
    },
    redraw: draw,
    stop() {
      clearTimeout(press);
      visible = false;
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      darkScheme.removeEventListener("change", onTheme);
    },
  };
  resize();
  return cell;
}
