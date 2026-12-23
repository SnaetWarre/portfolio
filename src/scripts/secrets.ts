// Words you can click, each doing what it says. Loaded when the first one is
// touched. Every find adds a sack beside the pallet on the home page.
import { find, found, robotView, secretCount, type Secret } from "./shared";
import { play } from "./sound";
import { reducedMotion, settle } from "./spring";

/* ---- the note in the corner ---- */

let note: HTMLElement | undefined, hideNote = 0;
export function tell(text: string, name?: Secret): void {
  const fresh = !note?.isConnected;
  if (fresh) {
    note = document.createElement("p");
    note.className = "find-note";
    note.setAttribute("aria-hidden", "true");
    document.body.append(note);
  }
  note!.textContent = text;
  if (name) {
    const first = find(name), count = document.createElement("span");
    count.textContent = `${found()} of ${secretCount}`;
    note!.append(count);
    if (first) void play("found");
    if (first && found() === secretCount) note!.append(" That was all of them.");
  }
  if (fresh) settle(note!, { opacity: 0, transform: "translateY(10px)" });
  clearTimeout(hideNote);
  hideNote = window.setTimeout(() => note?.remove(), 6000);
}

/* ---- one bit ---- */

function nudge(): void {
  const page = document.querySelector("main");
  if (!reducedMotion()) {
    page?.animate(
      [{ transform: "none" }, { transform: "translate(3px, -1px) rotate(0.12deg)", offset: 0.25 }, { transform: "translate(3px, -1px) rotate(0.12deg)", offset: 0.7 }, { transform: "none" }],
      { duration: 1100, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }
  void play("servo", 1);
  tell("One bit flipped. The page moved 3 px.", "nudge");
}

/* ---- the proof ---- */

function prove(command: HTMLElement): void {
  const lists = command.closest("article")?.querySelectorAll(":not(nav) > h2 ~ ol") ?? [];
  const laws = [...(lists[0]?.querySelectorAll("li") ?? [])];
  if (!laws.length || laws[0].querySelector(".verdict")) return;
  laws[0].scrollIntoView({ block: "center", behavior: reducedMotion() ? "instant" : "smooth" });
  laws.forEach((law, i) => window.setTimeout(() => {
    const tick = document.createElement("span");
    tick.className = "verdict";
    tick.setAttribute("aria-hidden", "true");
    tick.textContent = "✓";
    law.append(tick);
    settle(tick, { opacity: 0, transform: "scale(1.6)" });
    void play("note", i);
    if (i === laws.length - 1) window.setTimeout(() => tell("ALL PROOFS CHECK"), 350);
  }, 500 + i * 160));
}

/* ---- pseudo-labels ---- */

let labelling = false;
function label(stat: HTMLElement): void {
  if (labelling) return;
  const say = () => tell("Only 20% was labeled. The model filled in the rest, surest first.", "labels");
  const { highlights } = CSS as { highlights?: typeof CSS.highlights };
  if (!highlights || reducedMotion()) return say();
  labelling = true;
  // Four letters in five go blank, painted with the highlight API so the text
  // itself never changes.
  const ROUNDS = 14, rounds = Array.from({ length: ROUNDS }, () => new Highlight());
  const texts = [...(stat.closest("article, main")?.querySelectorAll("p") ?? [])].filter((p) => {
    const box = p.getBoundingClientRect();
    return box.top < innerHeight && box.bottom > 0;
  });
  for (const p of texts) {
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      for (let i = 0; i < node.length; i++) {
        if (!node.data[i].trim() || Math.random() < 0.2) continue;
        const range = new StaticRange({ startContainer: node, startOffset: i, endContainer: node, endOffset: i + 1 });
        // More letters are sure enough in the later rounds.
        rounds[Math.floor(Math.sqrt(Math.random()) * ROUNDS)].add(range);
      }
    }
  }
  const style = document.createElement("style");
  style.textContent = rounds.map((_, i) => `::highlight(unlabeled-${i})`).join() + "{color:rgb(var(--ink)/10%)}";
  document.head.append(style);
  rounds.forEach((round, i) => {
    highlights.set(`unlabeled-${i}`, round);
    window.setTimeout(() => {
      highlights.delete(`unlabeled-${i}`);
      void play("tick");
      if (i < ROUNDS - 1) return;
      style.remove();
      labelling = false;
      say();
    }, 900 + i * 170);
  });
}

/* ---- the lap timer ---- */

let lapStart = 0, laps = 1115;
function lap(event: number): void {
  void play("grip");
  if (!lapStart) {
    lapStart = event;
    return tell("The clock is running. Press again at the handoff.");
  }
  const seconds = (event - lapStart) / 1000;
  lapStart = event;
  const time = seconds < 60 ? `${seconds.toFixed(2)} s` : `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
  const verdict = seconds < 60 ? "Quick, for 520 m." : seconds >= 70 && seconds <= 85 ? "A real relay lap." : "Next runner.";
  tell(`Lap ${(++laps).toLocaleString("en")} in ${time}. ${verdict}`, "lap");
}

/* ---- */

export function reveal(el: HTMLElement): void {
  const name = el.dataset.secret as Secret | "proof";
  if (name === "robot") {
    void import("./robot").then(({ switchView }) => {
      switchView(!robotView());
      if (robotView()) tell("This is how the robot sees it.", "robot");
    });
  }
  if (name === "nudge") nudge();
  else if (name === "proof") prove(el);
  else if (name === "labels") label(el);
  else if (name === "lap") lap(performance.now());
  else if (name === "raft") {
    void import("./raft").then(({ openCluster }) => {
      if (openCluster(el.parentElement!)) tell("Three laptops. Pull a plug.", "raft");
    });
  }
}
document.addEventListener("astro:before-swap", () => { lapStart = 0; });
