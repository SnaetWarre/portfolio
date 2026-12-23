// The sound switch. Sound is on until the visitor mutes it, and the choice is
// remembered. Browsers keep a page silent until the first click or key press.
import type { Cue } from "./cues";

const KEY = "portfolio-sound";
const ON_BY_DEFAULT = true;
let on = ON_BY_DEFAULT;
try {
  on = (localStorage.getItem(KEY) ?? (ON_BY_DEFAULT ? "on" : "off")) === "on";
} catch { /* Keeps the default. */ }

let ac: AudioContext | undefined;
const watchers = new Set<() => void>();

export const soundOn = () => on;
export function onSoundChange(fn: () => void): () => void {
  watchers.add(fn);
  return () => void watchers.delete(fn);
}
export function setSound(next: boolean): void {
  on = next;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch { /* Kept for this visit. */ }
  if (!on) void ac?.suspend();
  for (const fn of watchers) fn();
}

/** A running audio context, or nothing when sound is off or not allowed yet. */
export async function audio(): Promise<AudioContext | undefined> {
  if (!on || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
  ac ??= new AudioContext({ latencyHint: "interactive" });
  if (ac.state !== "running") await ac.resume();
  return on && !document.hidden ? ac : undefined;
}

export const loadCues = () => import("./cues");

/** Play one short cue. `value` is a direction or a step on the scale. */
export async function play(cue: Cue, value = 0): Promise<void> {
  if (!on) return;
  const asked = performance.now();
  try {
    const [context, cues] = await Promise.all([audio(), loadCues()]);
    // Late sounds are worse than none.
    if (context && performance.now() - asked < 400) cues.playCue(context, cue, value);
  } catch { /* The site works without sound. */ }
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) void ac?.suspend();
});
