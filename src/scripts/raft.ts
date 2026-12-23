// A three-laptop cluster you can break, running the rules from the article:
// heartbeats, a pre-vote after 1.5 to 3 seconds of silence, two of three laptops
// to confirm a lap, and a leader that steps down when it can't reach a majority.
// Only every fifth 150 ms heartbeat is drawn, so nothing flickers.
import { play } from "./sound";
import { reducedMotion, settle } from "./spring";

interface Laptop {
  button: HTMLButtonElement;
  up: boolean;
  role: "leader" | "follower";
  term: number;
  laps: number;
  /** When it last heard the leader, and how long it waits. */
  heard: number;
  patience: number;
  /** The leader's record of when each laptop last answered. */
  acks: number[];
}
interface Packet { from: number; to: number; sent: number; kind: "beat" | "ack"; dot: HTMLElement; }

const BEAT = 750, TRAVEL = 260, QUORUM = 2;
const patience = () => 1500 + Math.random() * 1500;

export function openCluster(after: HTMLElement): boolean {
  if (after.nextElementSibling?.matches(".cluster")) return false;
  const root = document.createElement("div");
  root.className = "cluster";
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", "A Raft cluster of three laptops");
  root.innerHTML = `<div class="cluster-row"></div><p class="cluster-line" aria-live="polite"></p><button type="button" class="cluster-press">Record a lap</button>`;
  const row = root.querySelector<HTMLElement>(".cluster-row")!, line = root.querySelector<HTMLElement>("p")!;
  const say = (text: string) => { line.textContent = text; };

  let confirmed = 1115, waiting = 0;
  const nodes: Laptop[] = [0, 1, 2].map((i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.quiet = "";
    row.append(button);
    return { button, up: true, role: i ? "follower" : "leader", term: 1, laps: confirmed, heard: performance.now(), patience: patience(), acks: [0, 0, 0].map(() => performance.now()) };
  });
  const leader = () => nodes.find((n) => n.up && n.role === "leader");
  const name = (n: Laptop) => `Laptop ${nodes.indexOf(n) + 1}`;

  const paint = () => nodes.forEach((n, i) => {
    const role = n.up ? n.role : "unplugged";
    n.button.dataset.role = role;
    const text = `laptop ${i + 1}\n${role}\nterm ${n.term}\n${n.laps.toLocaleString("en")} laps`;
    if (n.button.textContent !== text) n.button.textContent = text;
    n.button.setAttribute("aria-label", `Laptop ${i + 1}, ${role}, ${n.laps} laps. ${n.up ? "Pull its plug" : "Plug it back in"}`);
  });

  nodes.forEach((n) => n.button.addEventListener("click", () => {
    n.up = !n.up;
    n.heard = performance.now();
    n.patience = patience();
    void play(n.up ? "pick" : "place");
    if (n.up) {
      n.role = "follower";
      say(`${name(n)} is back and listens for a leader.`);
    } else if (nodes.filter((o) => o.up).length < QUORUM) {
      say("One laptop can't be a majority. Nothing gets confirmed until a second one is back.");
    } else say(n.role === "leader" ? "The leader is gone. The others wait 1.5 to 3 seconds, then vote." : "Two of three are still up. Everything keeps working.");
    paint();
  }));
  root.querySelector(".cluster-press")!.addEventListener("click", () => {
    waiting++;
    if (leader()) beat();
    else say("No leader yet. The press keeps its own timestamp and waits.");
  });

  const packets: Packet[] = [];
  const send = (from: number, to: number, kind: Packet["kind"]) => {
    const dot = document.createElement("i");
    dot.hidden = reducedMotion();
    row.append(dot);
    packets.push({ from, to, kind, sent: performance.now(), dot });
  };
  let beatAt = 0;
  const beat = () => {
    beatAt = performance.now();
    const from = nodes.findIndex((n) => n.up && n.role === "leader");
    if (from >= 0) nodes.forEach((_, to) => to !== from && send(from, to, "beat"));
  };

  const arrive = (p: Packet, now: number) => {
    const from = nodes[p.from], to = nodes[p.to];
    if (!to.up) return;
    if (p.kind === "beat") {
      if (from.term < to.term) return;
      const behind = to.laps < from.laps;
      Object.assign(to, { role: "follower", term: from.term, laps: from.laps, heard: now });
      if (behind && from.up) say(`${name(to)} catches up from the leader.`);
      send(p.to, p.from, "ack");
    } else if (to.role === "leader") {
      to.acks[p.from] = now;
      if (!waiting || !nodes[p.from].up) return;
      // Its own copy and this one make two of three.
      confirmed += waiting;
      waiting = 0;
      to.laps = nodes[p.from].laps = confirmed;
      say(`Lap ${confirmed.toLocaleString("en")} is on two of three laptops, so it counts.`);
      void play("note", 3);
    }
  };

  const tick = (now: number) => {
    const boss = leader();
    if (boss) {
      const reach = nodes.filter((n) => n === boss || now - boss.acks[nodes.indexOf(n)] < 1500 + TRAVEL).length;
      if (reach < QUORUM) {
        boss.role = "follower";
        boss.heard = now;
        say(`${name(boss)} can't reach a majority, so it steps down.`);
      } else if (now - beatAt > BEAT) beat();
    }
    for (const n of nodes) {
      if (!n.up || n.role === "leader" || now - n.heard < n.patience) continue;
      n.heard = now;
      n.patience = patience();
      // The pre-vote: could I win? Only with a majority up and a log that isn't behind.
      const votes = nodes.filter((o) => o.up && o.laps <= n.laps).length;
      if (leader() || votes < QUORUM) continue;
      n.term = Math.max(...nodes.map((o) => o.term)) + 1;
      n.role = "leader";
      n.acks = nodes.map(() => now);
      say(`${name(n)} wins term ${n.term} with ${votes} votes. No laps lost.`);
      void play("servo", 1);
      beat();
    }
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i], along = (now - p.sent) / TRAVEL;
      const x = (n: number) => ((n + 0.5) / 3) * row.clientWidth;
      p.dot.style.transform = `translate(${x(p.from) + (x(p.to) - x(p.from)) * Math.min(1, along)}px, ${p.kind === "beat" ? -5 : 0}px)`;
      if (along < 1) continue;
      packets.splice(i, 1);
      p.dot.remove();
      arrive(p, now);
    }
    paint();
  };

  let raf = 0;
  const loop = (now: number) => {
    tick(now);
    raf = root.isConnected ? requestAnimationFrame(loop) : 0;
  };
  // Paused offscreen. Nobody times out for the time you weren't looking.
  let paused = 0;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      cancelAnimationFrame(raf);
      raf = 0;
      paused = performance.now();
    } else if (!raf) {
      const gap = paused ? performance.now() - paused : 0;
      for (const n of nodes) {
        n.heard += gap;
        n.acks = n.acks.map((t) => t + gap);
      }
      raf = requestAnimationFrame(loop);
    }
  }).observe(root);

  after.after(root);
  paint();
  say("Laptop 1 leads. Click a laptop to pull its plug.");
  settle(root, { opacity: 0, transform: "translateY(-8px)" });
  return true;
}
