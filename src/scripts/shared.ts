// What the separately loaded scripts share. It lives in module scope because the
// client router keeps modules alive while it swaps the document underneath.
import type { Spring } from "./spring";

/** A ring of height colours spreading over the point cloud. */
export interface Wave {
  x: number;
  y: number;
  r: number;
  width: number;
}

/** The pallet scene, as the page, the hold and the robot view see it. */
export interface Cell {
  /** How many sacks stand on the pallet. */
  readonly sacks: number;
  readonly waves: Wave[];
  /** Points above this height take the height colours. */
  colourFrom: number;
  /** Seconds a sack takes to settle. */
  pace: number;
  /** Where the camera is heading. `turn` is in radians per second. */
  camera: { pitch: number; dist: number; turn: number };
  /** Knock the camera; it springs back. */
  bump(zoom: number, turn: number): void;
  /** Lift this sack and clear every one before it. -1 stacks them all. */
  select(index: number): void;
  /** Bring one sack back, from the direction `from` in radians. */
  place(index: number, from: number): void;
  /** Bring in the sack for a secret that was just found. */
  reward(): void;
  /** Where a sack stands, in metres. */
  spot(index: number): { x: number; y: number };
  say(status: string, hint?: string): void;
  redraw(): void;
  stop(): void;
}

/** The home page: one long scroll with the pallet on stage. */
export interface Home {
  cell: Cell;
  /** Go to the previous or next chapter. False when scrolling should do it. */
  step(by: 1 | -1): boolean;
  /** Pick the next sack, or put the last one back. */
  pick(by: 1 | -1): boolean;
  /** Something was found: bring in its sack and count it. */
  found(): void;
  /** Move the box in the menu without going anywhere. */
  mark(index: number): void;
  /** Put the stage back to where the page is. */
  resume(): void;
  hold(): void;
  release(): void;
  halt(): void;
}

export const shared: { home?: Home } = {};

export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
export const at = (x: number): Spring => ({ x, v: 0 });

const read = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch { /* Kept until the next full page load. */ }
};

let robot = read("portfolio-robot-view") === "on";
export const robotView = () => robot;
export const setRobotView = (on: boolean) => {
  robot = on;
  write("portfolio-robot-view", on ? "on" : "off");
};

const SECRETS = ["raft", "robot", "nudge", "labels", "lap"] as const;
export type Secret = (typeof SECRETS)[number];
export const secretCount = SECRETS.length;

const stored = (read("portfolio-found") ?? "").split(",");
const finds = new Set<Secret>(SECRETS.filter((name) => stored.includes(name)));
export const found = () => finds.size;
/** Count a secret for this session. False when it was already found. */
export const find = (name: Secret) => {
  if (finds.has(name)) return false;
  finds.add(name);
  write("portfolio-found", [...finds].join());
  shared.home?.found();
  return true;
};
