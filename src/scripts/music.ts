// The music for a hold, written for this site: 124 BPM in D minor, 24 bars, with
// a D major ending. Every sack the robot picks plays one note of the melody, so
// the pallet is the sequencer. Everything is synthesized; there are no samples.
import { air, envelope, tone } from "./synth";

export const BPM = 124;
/** Seconds per sixteenth. */
export const STEP = 60 / BPM / 4;

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
// One chord per bar: root for the bass, then five voices.
const Dm = [38, 62, 65, 69, 72, 76], Bb = [34, 58, 62, 65, 69, 74], F = [41, 60, 65, 69, 72, 79], C = [36, 60, 64, 67, 72, 74];
const Gm = [43, 58, 62, 67, 70, 74], A7 = [33, 57, 61, 64, 67, 73];
const CHORDS = [
  Dm, Bb, F, C, // warming up
  Dm, Bb, F, C, Dm, Bb, Gm, C, // up to speed
  Gm, A7, // pallet change
  Dm, Bb, F, C, Gm, // flat out
  Bb, C, A7, // restacking
];
const MELODY = [2, 4, 3, 5, 4, 2, 5, 3, 1, 4, 3, 5, 2, 5, 4, 3, 5, 4, 3, 5];
const ARP = [0, 2, 1, 3, 2, 4, 3, 1];

export interface Band {
  /** Schedule one sixteenth, counted from the start of the hold. */
  step(index: number, t: number): void;
  /** A sack picked (`count` since the start) or put back. */
  pick(count: number, t: number, lead: boolean): void;
  stack(count: number, t: number): void;
  finale(t: number): void;
  /** Wind down like a machine losing power. */
  powerDown(seconds: number): void;
  close(): void;
}

export function startBand(ac: BaseAudioContext, out: AudioNode = ac.destination): Band {
  const master = ac.createGain(), limit = ac.createDynamicsCompressor(), tilt = ac.createBiquadFilter();
  master.gain.value = 0.42;
  limit.threshold.value = -16;
  limit.ratio.value = 5;
  limit.release.value = 0.16;
  tilt.type = "lowpass";
  tilt.frequency.value = 18000;
  tilt.connect(master).connect(limit).connect(out);

  // Bass, chords and arpeggio duck under the kick.
  const duck = ac.createGain();
  duck.connect(tilt);

  // A dotted-eighth echo, and a short room made from fading noise.
  const echo = ac.createDelay(1), feedback = ac.createGain(), echoTone = ac.createBiquadFilter(), echoIn = ac.createGain();
  echo.delayTime.value = STEP * 3;
  feedback.gain.value = 0.42;
  echoTone.type = "bandpass";
  echoTone.frequency.value = 1700;
  echoTone.Q.value = 0.5;
  echoIn.gain.value = 0.36;
  echoIn.connect(echo).connect(echoTone).connect(feedback).connect(echo);
  echoTone.connect(tilt);
  const room = ac.createConvolver(), roomIn = ac.createGain();
  const impulse = ac.createBuffer(2, Math.round(ac.sampleRate * 2.2), ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2;
  }
  room.buffer = impulse;
  roomIn.gain.value = 0.22;
  roomIn.connect(room).connect(tilt);

  const kick = (t: number, power: number) => {
    tone(ac, tilt, { t, from: 155, to: 45, peak: 0.9 * power, attack: 0.002, length: 0.26 });
    air(ac, tilt, { t, from: 3200, q: 0.8, peak: 0.16 * power, length: 0.01 });
    duck.gain.setValueAtTime(1, t);
    duck.gain.linearRampToValueAtTime(1 - 0.62 * power, t + 0.012);
    duck.gain.linearRampToValueAtTime(1, t + STEP * 3.4);
  };
  const hat = (t: number, open: boolean, peak: number) =>
    air(ac, tilt, { t, from: 7800, q: 0.7, type: "highpass", peak, length: open ? 0.13 : 0.035 });
  // The backbeat is a gripper letting go: a click, then air.
  const gripper = (t: number, peak: number) => {
    tone(ac, tilt, { t, from: 240, to: 130, peak: peak * 0.8, length: 0.06 });
    air(ac, tilt, { t, from: 1500, to: 900, q: 0.9, peak, length: 0.13 });
    air(ac, roomIn, { t, from: 2100, q: 0.8, peak: peak * 0.7, length: 0.09 });
  };
  const bass = (t: number, note: number, length: number, open: number) => {
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(180 + 1100 * open, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + length);
    filter.connect(duck);
    for (const detune of [-7, 7]) tone(ac, filter, { t, from: hz(note), type: "sawtooth", detune, peak: 0.2, attack: 0.004, length });
    tone(ac, duck, { t, from: hz(note), peak: 0.26, attack: 0.004, length });
  };
  const pluck = (t: number, note: number, peak: number, bright: number) => {
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(500 + 3800 * bright, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + 0.16);
    filter.connect(duck);
    filter.connect(echoIn);
    tone(ac, filter, { t, from: hz(note), type: "square", peak, attack: 0.003, length: 0.17 });
  };
  const pad = (t: number, chord: number[], length: number, open: number, peak: number) => {
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(300 + 500 * open, t);
    filter.frequency.linearRampToValueAtTime(500 + 2200 * open, t + length * 0.8);
    filter.connect(duck);
    filter.connect(roomIn);
    for (const note of chord.slice(1)) for (const detune of [-9, 8]) {
      const gain = envelope(ac, filter, t, peak, length * 0.3, length * 1.08);
      const osc = ac.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz(note);
      osc.detune.value = detune;
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + length * 1.1);
    }
  };
  const bells = ac.createGain();
  for (const to of [duck, echoIn, roomIn]) bells.connect(to);
  const bell = (t: number, note: number, peak: number, length: number) => {
    tone(ac, bells, { t, from: hz(note), type: "triangle", peak, attack: 0.003, length });
    tone(ac, bells, { t, from: hz(note) * 3.01, peak: peak * 0.22, attack: 0.002, length: length * 0.3 });
  };
  const riser = (t: number, length: number, peak: number) => {
    air(ac, tilt, { t, from: 350, to: 7000, q: 1.8, peak, attack: length * 0.96, length });
    tone(ac, tilt, { t, from: hz(45), to: hz(69), type: "sawtooth", peak: peak * 0.12, attack: length * 0.95, length });
  };

  const chordAt = (t16: number) => CHORDS[Math.min(CHORDS.length - 1, Math.floor(t16 / 16))];

  return {
    step(index, t) {
      const bar = Math.floor(index / 16), s = index % 16, chord = chordAt(index);
      if (bar >= CHORDS.length) return;
      const warm = bar < 4, change = bar === 12 || bar === 13, flat = bar >= 14 && bar < 19, stacking = bar >= 19;
      const last = bar === 21;

      if (warm) {
        if (index === 0) riser(t, STEP * 8, 0.06);
        if (s % 8 === 0) kick(t, 0.6 + bar * 0.08);
        if (bar >= 2 && s % 4 === 2) hat(t, false, 0.05);
      } else if (!change && !(last && s >= 8)) {
        if (s % 4 === 0) kick(t, 1);
        if (s % 4 === 2) hat(t, flat, flat ? 0.085 : 0.07);
        else if (flat || bar >= 8) hat(t, false, s % 2 ? 0.022 : 0.035);
        if (s % 8 === 4) gripper(t, flat ? 0.34 : 0.26);
      }

      // Bass on the off-beats, then in rolling sixteenths once it's flat out.
      if (!warm && !change && !last) {
        if (flat ? s % 4 !== 0 : s % 4 === 2) bass(t, chord[0] + (flat && s % 8 === 7 ? 12 : 0), STEP * (flat ? 0.9 : 1.7), flat ? 0.75 : 0.3 + bar * 0.03);
      } else if (warm && s === 0) bass(t, chord[0], STEP * 12, 0.1);

      if (!change) {
        const open = warm ? bar * 0.05 : flat ? 0.75 : stacking ? 0.9 : 0.2 + (bar - 4) * 0.05;
        if (!warm || s % 2 === 0) pluck(t, chord[1 + ARP[(s >> (warm ? 1 : 0)) % 8]] + (flat || stacking ? 12 : 0), warm ? 0.05 : 0.055, open);
      }

      if (s === 0 && bar >= 8) pad(t, chord, STEP * 16, change ? 0.8 : flat ? 0.6 : stacking ? 0.9 : 0.25, change ? 0.03 : 0.02);
      if (bar === 13 && s === 0) riser(t, STEP * 15, 0.16);
      if (bar === 20 && s === 0) riser(t, STEP * 30, 0.2);
      // Each layer of the new pallet lands on an off beat.
      if (change && s % 8 === 4) {
        tone(ac, tilt, { t, from: 120, to: 38, peak: 0.85, length: 0.42 });
        air(ac, roomIn, { t, from: 700, to: 200, q: 0.7, peak: 0.9, length: 0.2 });
      }
    },
    pick(count, t, lead) {
      const chord = chordAt(Math.round(count));
      const note = chord[MELODY[Math.floor(count / 4) % MELODY.length]] + 12;
      bell(t, note, lead ? 0.1 : 0.08, lead ? 0.4 : 0.6);
      air(ac, echoIn, { t, from: 900, to: 2600, q: 1.5, peak: 0.12, attack: 0.03, length: 0.12 });
    },
    stack(count, t) {
      const scale = [62, 65, 67, 69, 72];
      bell(t, scale[count % 5] + 12 * Math.floor(count / 5) - (count >= 15 ? 12 : 0), 0.075, 0.3);
      tone(ac, tilt, { t, from: 150, to: 60, peak: 0.3, length: 0.1 });
    },
    finale(t) {
      kick(t, 1);
      tone(ac, tilt, { t, from: hz(26), peak: 0.5, attack: 0.01, length: 3.6 });
      pad(t, [38, 62, 66, 69, 73, 76], 4.2, 0.9, 0.034);
      [86, 81, 78, 76, 74, 69].forEach((note, i) => bell(t + i * STEP * 2, note, 0.1 - i * 0.008, 1.6));
    },
    powerDown(seconds) {
      const now = ac.currentTime;
      tilt.frequency.setValueAtTime(9000, now);
      tilt.frequency.exponentialRampToValueAtTime(90, now + seconds);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + seconds);
    },
    close() {
      const now = ac.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.015);
      setTimeout(() => {
        limit.disconnect();
        feedback.disconnect();
      }, 40);
    },
  };
}
