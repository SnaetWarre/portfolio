// The home page: a list of entries on the left, a pallet with one sack for each
// on the right. Choosing an entry makes the robot unstack down to its sack.
import { brackets } from "./brackets";
import { glideTo, gliding } from "./glide";
import { startScene } from "./pallet";
import { clamp, robotView, shared, type Home } from "./shared";
import { play } from "./sound";
import { reducedMotion } from "./spring";

const wide = matchMedia("(min-width: 72rem)");

function startHome(main: HTMLElement, scene: HTMLElement): Home & { stop(): void } {
  const entries = [...main.querySelectorAll<HTMLElement>("[data-entry]")];
  const titles = entries.map((entry) => entry.querySelector<HTMLElement>("a")!);
  const life = new AbortController();
  const { signal } = life;
  let chosen = 0, scanned = 0;

  // The show that a hold starts. Its code, music included, loads on demand.
  type Show = { release(): boolean; stop(): void };
  let holding = false, show: Show | undefined, fading: Show | undefined, patience = 0;

  const say = () => cell.say(`Sack ${chosen + 1} of ${cell.sacks}`);
  const choose = (index: number, hint?: string) => {
    if (index === chosen && !hint) return;
    chosen = index;
    clearTimeout(scanned);
    entries.forEach((entry, i) => entry.toggleAttribute("data-on", i === index));
    if (show || fading) return;
    list.to(titles[index]);
    cell.select(index);
    cell.say(`Sack ${index + 1} of ${cell.sacks}`, hint);
  };

  /** Height the pallet covers at the top of a small screen. */
  const covered = () => (getComputedStyle(scene).position === "sticky" ? scene.offsetHeight : 0);
  const reveal = (index: number) => {
    const box = entries[index].getBoundingClientRect();
    if (!wide.matches) glideTo(index ? scrollY + box.top - covered() - 32 : 0);
    else if (box.top < 24 || box.bottom > innerHeight - 24) glideTo(scrollY + box.top - innerHeight / 3);
  };

  // Without a touch screen there are most likely arrow keys.
  if (!matchMedia("(pointer: coarse)").matches) scene.querySelector("[data-hint]")!.textContent = "← → to pick, drag to turn";
  const cell = startScene(scene, {
    tap() {
      choose((chosen + 1) % entries.length, "Hold to keep going");
      if (!wide.matches && chosen) reveal(chosen);
      void play(chosen ? "pick" : "place");
    },
    hold: () => home.hold(),
    release: () => home.release(),
  });
  const list = brackets(main);

  const home: Home & { stop(): void } = {
    cell,
    step(by) {
      const next = chosen + by;
      if (!entries[next]) return false;
      choose(next, "Hold → to keep going");
      titles[next].focus({ preventScroll: true });
      reveal(next);
      void play(by > 0 ? "pick" : "place");
      return true;
    },
    mark: (index) => list.to(titles[index]),
    resume() {
      if (show || fading) return;
      list.to(titles[chosen]);
      cell.select(chosen);
      say();
    },
    hold() {
      if (holding || show) return;
      holding = true;
      if (reducedMotion()) {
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
      list.remove();
      cell.stop();
    },
  };

  entries.forEach((entry, i) => {
    // Only a pointer that really moves chooses; scrolling under it does not.
    entry.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "touch" && (event.movementX || event.movementY)) choose(i);
    }, { signal });
    entry.addEventListener("focusin", () => choose(i), { signal });
  });

  // On a small screen the entry you are reading is the one the robot holds.
  const follow = () => {
    if (wide.matches || gliding()) return;
    const top = covered(), end = document.documentElement.scrollHeight - innerHeight;
    const line = top + (innerHeight - top) * (0.3 + 0.6 * clamp(scrollY / Math.max(1, end), 0, 1));
    let index = 0;
    entries.forEach((entry, i) => {
      if (entry.getBoundingClientRect().top < line) index = i;
    });
    choose(index);
  };
  addEventListener("scroll", follow, { passive: true, signal });

  const layout = new ResizeObserver(() => list.refresh());
  layout.observe(main);
  signal.addEventListener("abort", () => layout.disconnect());

  // Losing the window ends a hold at once: the key-up may never arrive.
  addEventListener("blur", home.halt, { signal });
  addEventListener("pagehide", home.halt, { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) home.halt();
  }, { signal });

  // Coming back from an entry's page, the robot still holds that sack.
  chosen = Math.max(0, titles.findIndex((title) => (title as HTMLAnchorElement).pathname === cameFrom));
  entries[chosen].setAttribute("data-on", "");
  list.to(titles[chosen]);
  cell.select(chosen);
  scanned = window.setTimeout(() => {
    if (!show) say();
  }, 1300);
  signal.addEventListener("abort", () => clearTimeout(scanned));
  return home;
}

// The client router swaps pages without reloading scripts, so start on every
// page load and clean up before every swap.
let current: ReturnType<typeof startHome> | undefined;
let cameFrom = "";
document.addEventListener("astro:before-preparation", (event) => { cameFrom = event.from.pathname; });
const stop = () => {
  current?.stop();
  current = shared.home = undefined;
};
document.addEventListener("astro:before-swap", stop);
document.addEventListener("astro:page-load", () => {
  stop();
  const scene = document.querySelector<HTMLElement>("[data-pallet-scene]");
  if (scene) current = shared.home = startHome(document.querySelector("main")!, scene);
});
