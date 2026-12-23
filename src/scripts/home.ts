// The home page: one long scroll with the pallet on stage. The robot unstacks it
// as you go down and stacks it again as you go up.
import { brackets } from "./brackets";
import { glideTo, gliding, scrollGoal } from "./glide";
import { startScene } from "./pallet";
import { clamp, found, robotView, secretCount, shared, type Home } from "./shared";
import { play } from "./sound";
import { reducedMotion } from "./spring";

const wide = matchMedia("(min-width: 64rem)");
// The race and the laptops are down there.
const MEDICAL = 2;

function startHome(main: HTMLElement, scene: HTMLElement): Home & { stop(): void } {
  const chapters = [...main.querySelectorAll<HTMLElement>("[data-chapter]")];
  const texts = chapters.map((chapter) => chapter.firstElementChild as HTMLElement);
  const menu = document.querySelector<HTMLElement>("[data-menu]")!;
  const links = [...menu.querySelectorAll("a")];
  const life = new AbortController();
  const { signal } = life;
  const touch = matchMedia("(pointer: coarse)").matches, still = reducedMotion();
  let chapter = 0, sack = 0, scrolled = 0;

  // The show that a hold starts. Its code, music included, loads on demand.
  type Show = { release(): boolean; stop(): void };
  let holding = false, show: Show | undefined, fading: Show | undefined, patience = 0;

  const cell = startScene(scene, {
    tap: () => home.pick(1),
    hold: () => home.hold(),
    release: () => home.release(),
  });
  const box = brackets(menu);

  const caption = () => {
    if (show || fading) return;
    const key = touch ? "Tap" : "→";
    const left = found() < secretCount ? `${found()} of ${secretCount} things tried` : "";
    const hint = chapter >= MEDICAL ? left : still ? `${key} to pick` : `${key} to pick, hold to keep going`;
    cell.say(`Sack ${sack + 1} of ${cell.sacks}`, hint);
  };
  const lift = (index: number) => {
    if (index === sack) return;
    sack = index;
    if (show || fading) return;
    cell.select(sack);
    caption();
  };

  const bars = [...main.querySelectorAll<HTMLElement>("#medical [data-bar]")];
  let racing: Animation[] = [];
  const race = () => {
    for (const run of racing) run.cancel();
    void play("servo", 1);
    // Both bars on one clock: 1182 seconds in six.
    racing = bars.map((bar, i) => bar.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: i ? 406 : 6000, fill: "backwards" }));
    racing[1].onfinish = () => void play("latch", 1);
    racing[0].onfinish = () => void play("latch", -1);
  };

  // The laptops load one chapter early.
  let asked = false;
  const wire = async () => {
    if (asked) return;
    asked = true;
    const { openCluster } = await import("./raft");
    if (!signal.aborted) openCluster(main.querySelector<HTMLElement>("[data-cluster] > span")!);
  };

  /* ---- where we are on the page ---- */

  const enter = (index: number) => {
    if (index === chapter) return;
    chapter = index;
    if (!show && !fading) box.to(links[index - 1] ?? null);
    caption();
    links.forEach((link, i) => {
      if (i === index - 1) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  const follow = () => {
    // A chapter begins once its text is past the middle, or clear of the stage.
    const line = innerHeight * (wide.matches ? 0.75 : 0.9);
    enter(Math.max(0, texts.findLastIndex((text) => text.getBoundingClientRect().top < line)));
    if (chapter >= MEDICAL) void wire();
    // The last sack goes when the page is at its end.
    const end = document.documentElement.scrollHeight - innerHeight;
    const next = Math.round(clamp(scrollY / Math.max(1, end), 0, 1) * (cell.sacks - 1));
    if (next === scrolled) return;
    scrolled = next;
    lift(next);
  };

  /** Scroll position that puts a chapter in the middle, or under the stage. */
  const rest = (index: number) => {
    if (!index) return 0;
    const section = chapters[index].getBoundingClientRect(), text = texts[index].getBoundingClientRect();
    if (!wide.matches) return scrollY + section.top;
    return scrollY + (text.height > innerHeight - 120 ? text.top - 80 : text.top + text.height / 2 - innerHeight / 2);
  };
  const go = (index: number) => {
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
      // Text that runs off the screen scrolls the normal way first.
      const text = texts[chapter].getBoundingClientRect();
      if (!gliding() && (by > 0 ? text.bottom > innerHeight + 8 && text.top < innerHeight / 2 : text.top < 40 && text.bottom > innerHeight / 2)) return false;
      go(next);
      void play("servo", by);
      return true;
    },
    pick(by) {
      if (show || sack + by < 0) return false;
      // After the last sack comes a full pallet.
      lift((sack + by) % cell.sacks);
      void play(by > 0 && sack ? "pick" : "place");
      return true;
    },
    found() {
      cell.reward();
      caption();
    },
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
    if (event.target.closest("[data-pick]")) return void home.pick(1);
    if (event.target.closest("[data-race]")) return race();
    if (event.target.closest(".cluster-row button")) void import("./secrets").then(({ tell }) => tell("Two of three is enough to keep counting.", "raft"));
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
