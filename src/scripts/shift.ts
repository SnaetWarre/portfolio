// What a hold starts: the robot works through two full pallets on the beat, and
// its vision spreads from the sacks to the page. Let go early and it winds down.
// Hold to the last pick and the whole site changes view.
import { BPM, startBand, STEP, type Band } from "./music";
import { detect, switchView, thingsInView } from "./robot";
import { robotView, type Home } from "./shared";
import { audio, onSoundChange, soundOn } from "./sound";

// In beats. The first pallet goes at one pick per bar, then two. The second goes
// at one per beat, and then everything comes back.
const CHANGE = 48, FLAT_OUT = 56, STACK = 76, FINALE = 88, END = 96;
interface Pick { beat: number; sack: number; }

export function startShift(home: Home, main: HTMLElement, ended: () => void) {
  const { cell } = home;
  const sacks = cell.sacks, slow = 4;
  const picks: Pick[] = Array.from({ length: sacks * 2 }, (_, i) =>
    i < slow ? { beat: 2 + i * 4, sack: i }
    : i < sacks ? { beat: 16 + (i - slow) * 2, sack: i }
    : { beat: FLAT_OUT + i - sacks, sack: i - sacks });
  const stacks = Array.from({ length: sacks }, (_, i) => STACK + (i * 10) / sacks);
  const rate = (beats: number) => `${Math.round(BPM / beats)} picks/min`;

  const start = performance.now();
  const beatNow = () => ((performance.now() - start) / 60000) * BPM;
  let raf = 0, last = start, over = false, finished = false;
  let picked = 0, landed = 0, layers = 0, phase = "", things: Element[] = [], seen = 0;

  /* ---- music, on a clock of its own once sound is on ---- */
  let band: Band | undefined, ac: AudioContext | undefined, offset = 0, step = 0;
  const openSound = async () => {
    const context = await audio();
    if (!context || over || band) return;
    ac = context;
    band = startBand(context);
    offset = context.currentTime - (performance.now() - start) / 1000;
    // Join in on the next sixteenth.
    step = Math.ceil((beatNow() + 0.05) * 4);
  };
  const closeSound = () => {
    band?.close();
    band = undefined;
  };
  const unwatch = onSoundChange(() => void (soundOn() ? openSound() : closeSound()));
  void openSound();

  // Sixteenths on which a sack is picked or put back.
  const pickSteps = new Map(picks.map((p, i) => [Math.round(p.beat * 4), i]));
  const stackSteps = new Map(stacks.map((beat, i) => [Math.round(beat * 4), i]));
  const schedule = () => {
    if (!band || !ac) return;
    while (step < END * 4 && offset + step * STEP < ac.currentTime + 0.16) {
      const t = offset + step * STEP;
      if (t > ac.currentTime - 0.01) {
        band.step(step, t);
        if (pickSteps.has(step)) band.pick(step, t, step >= FLAT_OUT * 4);
        const stacked = stackSteps.get(step);
        if (stacked !== undefined) band.stack(stacked, t);
        if (step === FINALE * 4) band.finale(t);
      }
      step++;
    }
  };

  /* ---- picture ---- */
  const enter = (name: string, hint: string, pace: number, camera: Partial<typeof cell.camera>) => {
    if (phase === name) return;
    phase = name;
    cell.pace = pace;
    Object.assign(cell.camera, camera);
    cell.say(name, soundOn() || beatNow() >= CHANGE ? hint : `${hint}, no sound`);
  };
  const wave = (sack: number, width: number) => {
    const { x, y } = cell.spot(sack);
    cell.waves.push({ x, y, r: 0, width });
  };
  /** The robot notices one more thing on the page. */
  const notice = () => {
    if (seen % 12 === 0) things = thingsInView();
    const thing = things[seen++ % Math.max(1, things.length)];
    if (thing) detect(thing, 0, 1300);
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000), beat = beatNow();
    last = now;
    schedule();

    if (beat < 16) enter("Warming up", rate(4), 0.55, { pitch: 0.55, dist: 3.35, turn: 0.16 });
    else if (beat < CHANGE) enter("Up to speed", rate(2), 0.42, { pitch: 0.62, dist: 3.15, turn: 0.4 });
    else if (beat < FLAT_OUT) enter("Changing the pallet", "Don't let go", 0.45, { pitch: 1.12, dist: 3.5, turn: -0.5 });
    else if (beat < STACK) enter("Flat out", rate(1), 0.26, { pitch: 0.5, dist: 2.95, turn: 0.95 });
    else if (beat < FINALE) enter("Restacking", "Nearly there", 0.42, { pitch: 0.8, dist: 3.6, turn: -1.3 });

    while (picked < picks.length && beat >= picks[picked].beat) {
      const { sack } = picks[picked];
      cell.select(sack);
      cell.bump(picked < sacks ? 0.35 : 0.8, picked < sacks ? 0.4 : 1.2);
      home.mark(sack % 9);
      if (picked >= slow) wave(sack, picked < sacks ? 0.05 : 0.13);
      if (beat >= 32) notice();
      picked++;
    }
    if (beat >= CHANGE && beat < FLAT_OUT) {
      if (!layers) cell.select(sacks);
      // A layer sets off half a beat early and lands with its thud.
      while (layers < 4 && beat >= CHANGE + 0.5 + layers * 2) {
        const top = sacks - 5 * (layers + 1);
        for (let i = top; i < top + 5; i++) cell.place(i, Math.PI / 2);
        layers++;
      }
    }
    if (beat >= STACK && landed < stacks.length) {
      if (!landed) cell.select(sacks);
      while (landed < stacks.length && beat >= stacks[landed] - 0.4) {
        // Bottom layer first, from all around.
        cell.place(sacks - 1 - landed, landed * 2.4);
        if (landed % 2) notice();
        landed++;
      }
    }
    for (const w of cell.waves) w.r += dt * 2.4;
    while (cell.waves[0]?.r > 2.4) cell.waves.shift();

    if (beat >= FINALE && !finished) {
      finished = true;
      cell.pace = 0.6;
      Object.assign(cell.camera, { pitch: 0.6, dist: 3.5, turn: 0.085 });
      cell.bump(2.4, 0);
      main.removeAttribute("data-live");
      switchView(!robotView());
      cell.say(robotView() ? "Robot view on" : "Robot view off", `${picks.length} sacks, no drops`);
    }
    if (beat >= END) return close();
    raf = requestAnimationFrame(frame);
  };

  function leave(): void {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    unwatch();
    main.removeAttribute("data-live");
    cell.waves.length = 0;
    cell.pace = 0.6;
    Object.assign(cell.camera, { pitch: 0.6, dist: 3.5, turn: 0.085 });
  }
  function close(): void {
    if (over) return;
    leave();
    const tail = band;
    setTimeout(() => tail?.close(), 2500);
    ended();
  }

  main.setAttribute("data-live", "");
  cell.select(-1);
  raf = requestAnimationFrame(frame);

  return {
    /** Let go. True when it stops here; from the restacking on it finishes alone. */
    release(): boolean {
      if (over || beatNow() >= STACK) return true;
      const count = picked;
      leave();
      const tail = band;
      tail?.powerDown(0.7);
      setTimeout(() => tail?.close(), 750);
      ended();
      cell.say(`Stopped at ${count} of ${picks.length}`, "Hold longer");
      return false;
    },
    /** Stop dead: the window lost focus, the page changed, or Escape. */
    stop(): void {
      if (over) return closeSound();
      leave();
      closeSound();
      ended();
    },
  };
}
