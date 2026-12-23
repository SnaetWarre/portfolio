// The interface sounds of a robot cell: servo ticks, a soft gripper, a vacuum cup.
// All of them are short and quiet, and quick repeats get quieter still.
import { air, tone } from "./synth";

export type Cue = "tick" | "grip" | "latch" | "copied" | "servo" | "pick" | "place" | "note" | "found";

const LEVEL = 0.5;
// D minor pentatonic, the key of the music.
const SCALE = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5];

let heat = 0, last = -1e9;
let bus: { ac: BaseAudioContext; out: GainNode } | undefined;

export function playCue(ac: BaseAudioContext, cue: Cue, value: number): void {
  if (bus?.ac !== ac) {
    bus = { ac, out: ac.createGain() };
    bus.out.connect(ac.destination);
  }
  const { out } = bus;
  const now = performance.now();
  heat = Math.min(1, heat * Math.exp((last - now) / 900) + 0.14);
  last = now;
  // Musical cues are a sequence on purpose, so they keep their level.
  const level = cue === "note" || cue === "found" ? LEVEL : LEVEL * (1 - 0.75 * Math.max(0, heat - 0.15));
  out.gain.setValueAtTime(level, ac.currentTime);

  const t = ac.currentTime + 0.002;
  const jitter = 1 + (Math.random() - 0.5) * 0.08;
  const jaw = (at: number, peak: number) => {
    air(ac, out, { t: at, from: 2600 * jitter, to: 1500, q: 1.2, peak, length: 0.018 });
    tone(ac, out, { t: at, from: 190 * jitter, to: 95, peak: peak * 0.9, length: 0.045 });
  };

  if (cue === "tick") {
    air(ac, out, { t, from: 4200 * jitter, to: 3000, q: 1.4, peak: 0.14, length: 0.012 });
    tone(ac, out, { t, from: 1750 * jitter, to: 1150, peak: 0.045, length: 0.02 });
  } else if (cue === "grip") {
    jaw(t, 0.2);
    jaw(t + 0.042, 0.1);
  } else if (cue === "latch") {
    jaw(t, 0.18);
    tone(ac, out, { t: t + 0.03, from: value > 0 ? 330 : 440, to: value > 0 ? 440 : 294, type: "triangle", peak: 0.09, attack: 0.008, length: 0.11 });
  } else if (cue === "copied") {
    jaw(t, 0.16);
    tone(ac, out, { t: t + 0.05, from: 587.33, peak: 0.08, attack: 0.004, length: 0.13 });
    tone(ac, out, { t: t + 0.12, from: 880, peak: 0.07, attack: 0.004, length: 0.2 });
  } else if (cue === "servo") {
    const [from, to] = value < 0 ? [330, 250] : [250, 330];
    tone(ac, out, { t, from: from * jitter, to, type: "triangle", peak: 0.07, attack: 0.012, length: 0.09 });
    air(ac, out, { t: t + 0.075, from: 3000, q: 1.4, peak: 0.07, length: 0.012 });
  } else if (cue === "pick") {
    air(ac, out, { t, from: 700, to: 2600, q: 1.6, peak: 0.11, attack: 0.05, length: 0.16 });
    tone(ac, out, { t, from: 120, to: 210, peak: 0.12, attack: 0.02, length: 0.14 });
  } else if (cue === "place") {
    tone(ac, out, { t, from: 170, to: 62, peak: 0.24, length: 0.13 });
    air(ac, out, { t, from: 900, to: 300, q: 0.8, peak: 0.1, length: 0.07 });
  } else if (cue === "note") {
    const f = SCALE[Math.max(0, Math.min(SCALE.length - 1, value))];
    tone(ac, out, { t, from: f, peak: 0.1, attack: 0.003, length: 0.24 });
    tone(ac, out, { t, from: f * 2, peak: 0.03, attack: 0.002, length: 0.12 });
  } else if (cue === "found") {
    [0, 3, 5, 8].forEach((n, i) => tone(ac, out, { t: t + i * 0.075, from: SCALE[n], type: "triangle", peak: 0.08, attack: 0.004, length: 0.32 }));
  }
}
