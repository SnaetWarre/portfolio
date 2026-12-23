// Small Web Audio voices shared by the interface cues and the music.
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function noise(ac: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(ac);
  if (!buffer) {
    buffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ac, buffer);
  }
  return buffer;
}

/** A gain that rises to `peak` in `attack` seconds and is gone after `length`. */
export function envelope(ac: BaseAudioContext, out: AudioNode, t: number, peak: number, attack: number, length: number): GainNode {
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  gain.connect(out);
  return gain;
}

export interface Tone {
  t: number;
  from: number;
  to?: number;
  peak: number;
  attack?: number;
  length: number;
  type?: OscillatorType;
  detune?: number;
}

export function tone(ac: BaseAudioContext, out: AudioNode, o: Tone): void {
  const osc = ac.createOscillator();
  osc.type = o.type ?? "sine";
  osc.detune.value = o.detune ?? 0;
  osc.frequency.setValueAtTime(o.from, o.t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, o.t + o.length);
  osc.connect(envelope(ac, out, o.t, o.peak, o.attack ?? 0.002, o.length));
  osc.start(o.t);
  osc.stop(o.t + o.length + 0.02);
}

export interface Air {
  t: number;
  from: number;
  to?: number;
  q?: number;
  peak: number;
  attack?: number;
  length: number;
  type?: BiquadFilterType;
}

/** Filtered noise: valves, jaws, hats. */
export function air(ac: BaseAudioContext, out: AudioNode, o: Air): void {
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  source.buffer = noise(ac);
  source.loop = true;
  filter.type = o.type ?? "bandpass";
  filter.Q.value = o.q ?? 1;
  filter.frequency.setValueAtTime(o.from, o.t);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, o.t + o.length);
  source.connect(filter).connect(envelope(ac, out, o.t, o.peak, o.attack ?? 0.001, o.length));
  source.start(o.t, Math.random() * 0.9);
  source.stop(o.t + o.length + 0.02);
}
