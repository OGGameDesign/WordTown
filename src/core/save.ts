// Everything the player keeps, in localStorage under "wt.save". Bump VERSION and add a step to MIGRATE
// whenever the shape changes, so old saves keep working.
import { dayKey } from "./date";

export type Materials = { petals: number; flour: number; ink: number; paper: number };
/** Karma Garden's flower settings: palette, gradient, size, petal count, petal shape, layers */
export type FlowerCfg = { pal: number; grad: number; size: number; count: number; shape: number; layers: number };
export type Flower = { sp: string; cfg: FlowerCfg; day: string; words: number; planted?: string };

export type PuzzleProgress = { found: string[]; done?: boolean; hintsUsed?: number; extra?: Record<string, unknown> };

export interface Save {
  v: number;
  created: string;
  coins: number;
  mat: Materials;
  /** finished town projects, by id: permanent */
  built: string[];
  /** building levels by place id */
  levels: Record<string, number>;
  /** today's puzzle progress: key "YYYY-MM-DD:place" */
  puzzles: Record<string, PuzzleProgress>;
  flowers: Flower[];
  streak: { last: string; count: number };
  quests: { day: string; claimed: string[] };
  talked: Record<string, string>;
  settings: { sound: boolean; music: boolean };
  intro: boolean;
}

export const VERSION = 1;
const KEY = "wt.save";

export function fresh(): Save {
  return {
    v: VERSION,
    created: dayKey(),
    coins: 50,
    mat: { petals: 0, flour: 0, ink: 0, paper: 0 },
    built: [],
    levels: { hall: 1, florist: 1, bakery: 1 },
    puzzles: {},
    flowers: [],
    streak: { last: "", count: 0 },
    quests: { day: "", claimed: [] },
    talked: {},
    settings: { sound: true, music: true },
    intro: false,
  };
}

const MIGRATE: Record<number, (s: any) => any> = {
  // 1: s => ({ ...s, v: 2, newField: ... }),
};

export function migrate(raw: any): Save {
  if (!raw || typeof raw !== "object" || typeof raw.v !== "number") return fresh();
  let s = raw;
  while (s.v < VERSION && MIGRATE[s.v]) s = MIGRATE[s.v](s);
  return { ...fresh(), ...s, settings: { ...fresh().settings, ...s.settings }, v: VERSION };
}

export function load(): Save {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    return fresh();
  }
}

export let S: Save = typeof localStorage !== "undefined" ? load() : fresh();

export function save(): boolean {
  try {
    // drop puzzle progress older than two weeks so storage doesn't grow forever
    const keep = Object.keys(S.puzzles).sort().slice(-60);
    S.puzzles = Object.fromEntries(keep.map(k => [k, S.puzzles[k]]));
    localStorage.setItem(KEY, JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}

/** start again from nothing, keeping only the sound settings */
export function resetSave() {
  S = { ...fresh(), settings: S.settings };
  save();
}
