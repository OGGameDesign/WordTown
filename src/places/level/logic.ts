// The rules of the painted wheel puzzles. No DOM in here, so they can be tested.
import type { Level } from "./levels";
export const HINTS = 3;
export const allWords = (l: Level) => l.chains?.flat() ?? [...l.words, ...Object.keys(l.secrets)];
/** does this word use the golden middle letter? */
export const golden = (l: Level, w: string) => !!l.center && w.includes(l.center);
export const allSeven = (l: Level, w: string) => l.kind === "hive" && new Set(w).size === 7;
export const minLen = (l: Level) => (l.kind === "hive" ? 4 : 3);
export const points = (l: Level, w: string) => l.kind === "hive" ? (allSeven(l, w) ? 500 : [100, 200, 300, 400][Math.min(w.length, 7) - 4]) : (golden(l, w) ? 2 : 1) * (w in l.secrets ? 500 : !l.words.includes(w) ? 50 : [100, 200, 300, 400][Math.min(w.length, 6) - 3]);
export const timeBonus = (left: number) => Math.max(0, Math.ceil(left)) * 5;

/** can `w` be spelled with each letter tile used at most once? */
export function spellable(w: string, letters: string): boolean {
  const pool = [...letters];
  return [...w].every(ch => { const i = pool.indexOf(ch); if (i < 0) return false; pool.splice(i, 1); return true; });
}

/** can this puzzle's letters make `w`? In a hive they may repeat. */
export const fits = (l: Level, w: string) => (l.kind === "hive" ? w.includes(l.must!) && [...w].every(c => l.letters.includes(c)) : spellable(w, l.letters));

export interface LevelState {
  found: string[];
  /** letters given away by hints, by word */
  shown: Record<string, number>;
  hints: number;
  left: number; // seconds; running out only loses the time bonus
  won: boolean;
  tipped?: boolean; // the coins for the all-letters word have been paid
}
export const freshState = (l: Level): LevelState => ({ found: [], shown: {}, hints: l.kind === "orders" || l.kind === "grid" ? HINTS + 2 : HINTS, left: l.time, won: false });
export const scoreOf = (l: Level, s: LevelState) => s.found.reduce((n, w) => n + points(l, w), 0);

/** score needed for each star in a "list" level */
export function starScores(l: Level): number[] {
  if (l.stars) return l.stars;
  const total = allWords(l).reduce((n, w) => n + points(l, w), 0);
  return [0.22, 0.44, 0.66].map(k => Math.round((total * k) / 100) * 100);
}
/** 0..1. Lists go by score; orders and crosswords by words solved. */
export function progressOf(l: Level, s: LevelState): number {
  if (l.kind === "count") return Math.min(1, s.found.length / l.target!);
  if (l.kind === "list" || l.kind === "hive") return Math.min(1, scoreOf(l, s) / starScores(l)[2]);
  return l.words.filter(w => s.found.includes(w)).length / l.words.length;
}
export const starsOf = (l: Level, s: LevelState) => (l.kind === "list" || l.kind === "hive" ? starScores(l).filter(x => scoreOf(l, s) >= x).length : Math.floor(progressOf(l, s) * 3 + 1e-9));

export type Result = "short" | "repeat" | "unknown" | "word" | "secret" | "bonus";
export function submit(l: Level, s: LevelState, word: string, valid: (w: string) => boolean): Result {
  const w = word.toLowerCase(), listed = allWords(l).includes(w);
  if (w.length < minLen(l)) return "short";
  if (s.found.includes(w)) return "repeat";
  if (!fits(l, w) || !(listed || valid(w))) return "unknown";
  s.found.push(w);
  return w in l.secrets || allSeven(l, w) ? "secret" : listed || l.kind === "hive" ? "word" : "bonus";
}

/** Give away the next letter of an unfound word, staying on one word until only its last letter is left. */
export function hint(l: Level, s: LevelState): string | null {
  if (s.hints <= 0) return null;
  const open = allWords(l).filter(w => !s.found.includes(w) && (s.shown[w] || 0) < w.length - 1);
  const w = open.find(x => s.shown[x]) ?? open[0];
  if (!w) return null;
  s.shown[w] = (s.shown[w] || 0) + 1;
  s.hints--;
  return w;
}
