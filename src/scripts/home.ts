// The home page: one long scroll. Every chapter has something that works, loaded
// when you get close to it.
import { brackets } from "./brackets";
import { glideTo, gliding, scrollGoal } from "./glide";
import { startScene } from "./pallet";
import { robotView, shared, type Home } from "./shared";
import type { Demo } from "./sketch";
import { play } from "./sound";
import { reducedMotion } from "./spring";

const demos: Record<string, () => Promise<{ start(canvas: HTMLCanvasElement, root: HTMLElement): Demo }>> = {
  inspection: () => import("./inspection"),
  medical: () => import("./matching"),
  award: () => import("./fusion"),
  plants: () => import("./labels"),
};

function startHome(main: HTMLElement, scene: HTMLElement): Home & { stop(): void } {
  const chapters = [...main.querySelectorAll<HTMLElement>("[data-chapter]")];
  const menu = document.querySelector<HTMLElement>("[data-menu]")!;
  const links = [...menu.querySelectorAll("a")];
  const life = new AbortController();
  const { signal } = life;
  const touch = matchMedia("(pointer: coarse)").matches, still = reducedMotion();
  let chapter = 0, sack = 0;

  // The show that a hold starts. Its code, music included, loads on demand.
  type Show = { release(): boolean; stop(): void };
  let holding = false, show: Show | undefined, fading: Show | undefined, patience = 0;

  const cell = startScene(scene, {
    tap: () => pick(1),
    grab: () => clearInterval(idle),
    hold: () => home.hold(),
    release: () => home.release(),
  });
  const box = brackets(menu);

  const caption = () => {
    if (show || fading) return;
    const key = touch ? "Tap" : "→";
    cell.say(`Sack ${sack + 1} of ${cell.sacks}`, still ? `${key} to pick` : `${key} to pick, hold for more`);
  };
  const pick = (by: number, own = true) => {
    if (own) clearInterval(idle);
    if (show || sack + by < 0) return false;
    // After the last sack comes a full pallet.
    sack = (sack + by) % cell.sacks;
    if (!fading) cell.select(sack);
    caption();
    if (own) void play(by > 0 && sack ? "pick" : "place");
    return true;
  };
  // The robot works on its own, silently, until someone takes over.
  const idle = still ? 0 : window.setInterval(() => {
    const { top, bottom } = scene.getBoundingClientRect();
    if (!document.hidden && top < innerHeight * 0.8 && bottom > 0) pick(1, false);
  }, 4000);
  signal.addEventListener("abort", () => clearInterval(idle));

  const bars = [...main.querySelectorAll<HTMLElement>("#medical [data-bar]")];
  const times = bars.map((bar) => bar.parentElement!.querySelector("dd")!);
  const ends = [1182, 80];
  let racing: Animation[] = [], ticking = 0;
  signal.addEventListener("abort", () => cancelAnimationFrame(ticking));
  /** The seconds beside the bars count along with them. */
  const tick = () => {
    const now = (Number(racing[0].currentTime ?? 6000) / 6000) * ends[0];
    times.forEach((time, i) => { time.textContent = `${Math.min(ends[i], Math.round(now)).toLocaleString("en")} s`; });
    ticking = now < ends[0] ? requestAnimationFrame(tick) : 0;
  };
  const race = (asked = true) => {
    for (const run of racing) run.cancel();
    cancelAnimationFrame(ticking);
    if (asked) void play("servo", 1);
    // Both bars on one clock: 1182 seconds in six.
    racing = bars.map((bar, i) => bar.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: i ? 406 : 6000, fill: "backwards" }));
    tick();
    if (!asked) return;
    racing[1].onfinish = () => void play("latch", 1);
    racing[0].onfinish = () => void play("latch", -1);
  };

  const running = new Map<string, Demo>();
  const load = async (id: string) => {
    if (id === "apolloon") {
      const { openCluster } = await import("./raft");
      if (!signal.aborted) openCluster(main.querySelector<HTMLElement>("[data-cluster] > span")!);
      return;
    }
    const root = main.querySelector<HTMLElement>(`#${id} [data-sketch]`)!;
    const { start } = await demos[id]();
    if (signal.aborted) return;
    const demo = start(root.querySelector("canvas")!, root);
    running.set(id, demo);
    root.querySelector("[data-act]")?.addEventListener("click", () => demo.act(), { signal });
  };
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      void load(target.id);
    }
  }, { rootMargin: "500px" });
  for (const one of chapters) if (one.id in demos || one.id === "apolloon") near.observe(one);
  signal.addEventListener("abort", () => {
    near.disconnect();
    for (const demo of running.values()) demo.stop();
  });

  /* ---- things settle into place as you reach them ---- */

  if (!still) {
    const waiting = new Map<Element, Animation[]>();
    const rise = (one: Element, i: number) => {
      const run = one.animate([{ opacity: 0, transform: "translateY(20px)" }, {}], { duration: 600, delay: i * 60, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
      run.pause();
      return run;
    };
    for (const one of chapters) waiting.set(one, [...one.children].flatMap((part) => [...part.children].map(rise)));
    const show = (one: Element) => {
      waiting.get(one)?.forEach((run) => run.play());
      waiting.delete(one);
    };
    const reached = new IntersectionObserver((entries) => {
      for (const { isIntersecting, boundingClientRect, target } of entries) {
        if (!isIntersecting && boundingClientRect.top > 0) continue;
        reached.unobserve(target);
        show(target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const one of chapters) reached.observe(one);
    // The race waits until its bars are in view, or nobody sees the start.
    const lined = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      lined.disconnect();
      if (!racing.length) race(false);
    }, { rootMargin: "0px 0px -15% 0px" });
    lined.observe(bars[1]);
    signal.addEventListener("abort", () => lined.disconnect());
    addEventListener("beforeprint", () => [...waiting.keys()].forEach(show), { signal });
    signal.addEventListener("abort", () => reached.disconnect());
  }

  /* ---- where we are on the page ---- */

  const enter = (index: number) => {
    if (index === chapter) return;
    chapter = index;
    if (!show && !fading) box.to(links[index - 1] ?? null);
    links.forEach((link, i) => {
      if (i === index - 1) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  let chosen = 0;
  const follow = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    const now = chapters.findLastIndex((one) => one.getBoundingClientRect().top < innerHeight * 0.45);
    const ended = end > 0 && scrollY >= end - 2;
    if (!ended && !gliding()) chosen = 0;
    // The last chapters are short, so at the end of the page believe the menu.
    enter(ended ? chosen || chapters.length - 1 : scrollY < 60 ? 0 : Math.max(0, now));
  };

  /** Scroll position that puts a chapter's first line near the top. */
  const rest = (index: number) => (index ? scrollY + chapters[index].getBoundingClientRect().top - 32 : 0);
  const go = (index: number) => {
    chosen = index;
    glideTo(rest(index));
    // Tab carries on from here.
    chapters[index].querySelector<HTMLElement>("h1, h2")!.focus({ preventScroll: true });
  };

  const home: Home & { stop(): void } = {
    cell,
    step(by) {
      const y = scrollGoal(), stops = chapters.map((_, i) => rest(i));
      const next = by > 0 ? stops.findIndex((stop) => stop > y + 80) : stops.findLastIndex((stop) => stop < y - 80);
      if (next < 0) return false;
      // A chapter that runs off the screen scrolls the normal way first.
      const { top, bottom } = chapters[chapter].getBoundingClientRect();
      if (!gliding() && (by > 0 ? bottom > innerHeight + 160 : top < -160)) return false;
      go(next);
      void play("servo", by);
      return true;
    },
    act(by) {
      if (show) return false;
      const { id } = chapters[chapter];
      if (id === "top" || id === "captic") return pick(by);
      if (by < 0) return false;
      if (id === "apolloon") main.querySelector<HTMLElement>(".cluster-row [data-role=unplugged], .cluster-row [data-role=leader]")?.click();
      running.get(id)?.act();
      return running.has(id) || id === "apolloon";
    },
    found: () => cell.reward(),
    mark: (index) => box.to(links[index % links.length]),
    resume() {
      if (show || fading) return;
      cell.select(sack);
      box.to(links[chapter - 1] ?? null);
      caption();
    },
    hold() {
      if (holding || show) return;
      holding = true;
      clearInterval(idle);
      if (still) {
        // No show, but the same ending for anyone who holds on for a moment.
        patience = window.setTimeout(async () => {
          const robot = await import("./robot");
          robot.switchView(!robotView());
          cell.say(robotView() ? "Robot view on" : "Robot view off");
        }, 1200);
        return;
      }
      import("./shift").then(({ startShift }) => {
        if (!holding || shared.home !== home) return;
        fading?.stop();
        fading = undefined;
        // The show is on the pallet, so go there first.
        const box = scene.getBoundingClientRect();
        if (box.top < 0 || box.bottom > innerHeight) glideTo(scrollY + box.top - Math.max(60, (innerHeight - box.height) / 2));
        const mine: Show = startShift(home, main, () => {
          if (show === mine) show = undefined;
          if (fading === mine) fading = undefined;
          home.resume();
        });
        show = mine;
      }, () => { holding = false; });
    },
    release() {
      holding = false;
      clearTimeout(patience);
      // After the last pick the show finishes on its own.
      if (show?.release()) {
        fading = show;
        show = undefined;
      }
    },
    halt() {
      holding = false;
      clearTimeout(patience);
      const running = [show, fading];
      show = fading = undefined;
      for (const one of running) one?.stop();
    },
    stop() {
      home.halt();
      life.abort();
      box.remove();
      cell.stop();
    },
  };

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("[data-pick]")) return void pick(1);
    if (event.target.closest("[data-race]")) return race();
    if (event.target.closest(".cluster-row button") && event.isTrusted) void import("./secrets").then(({ tell }) => tell("Two of three is enough to keep counting.", "raft"));
    const link = event.target.closest<HTMLAnchorElement>("a[data-go]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const index = chapters.findIndex((c) => `#${c.id}` === link.hash);
    go(index);
    history.replaceState(history.state, "", index ? link.hash : location.pathname);
  }, { signal, capture: true });
  // The hold as a button, for a mouse, a finger, or Space and Enter.
  const holdButton = main.querySelector<HTMLElement>("[data-hold]")!;
  holdButton.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    holdButton.setPointerCapture(event.pointerId);
    home.hold();
  }, { signal });
  for (const type of ["pointerup", "pointercancel", "blur"]) holdButton.addEventListener(type, () => home.release(), { signal });
  holdButton.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) home.hold();
  }, { signal });
  holdButton.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") home.release();
  }, { signal });
  holdButton.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });

  addEventListener("scroll", follow, { passive: true, signal });
  const layout = new ResizeObserver(() => {
    box.refresh();
    follow();
  });
  layout.observe(main);
  signal.addEventListener("abort", () => layout.disconnect());

  // Losing the window ends a hold at once: the key-up may never arrive.
  addEventListener("blur", home.halt, { signal });
  addEventListener("pagehide", home.halt, { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) home.halt();
  }, { signal });

  cell.select(0);
  follow();
  caption();
  return home;
}

// The client router swaps pages without reloading scripts, so start on every
// page load and clean up before every swap.
let current: ReturnType<typeof startHome> | undefined;
const stop = () => {
  current?.stop();
  current = shared.home = undefined;
};
document.addEventListener("astro:before-swap", stop);
document.addEventListener("astro:page-load", () => {
  stop();
  const scene = document.querySelector<HTMLElement>("[data-stage]");
  if (scene) current = shared.home = startHome(document.querySelector("main")!, scene);
});
