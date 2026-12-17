// Today's progress in each place, and what the town pays you for it.
import { dayKey, daysBetween } from "../core/date";
import { emit } from "../core/events";
import { restoreNext } from "./restore";
import { S, save, type Materials, type PuzzleProgress } from "../core/save";

export const MAT_ICON: Record<keyof Materials, string> = { petals: "🌸", flour: "🌾", ink: "🖋️", paper: "📜" };
export const MAT_NAME: Record<keyof Materials, string> = { petals: "petals", flour: "flour", ink: "ink", paper: "paper" };

export function progress(place: string): PuzzleProgress {
  const k = `${dayKey()}:${place}`;
  return (S.puzzles[k] ||= { found: [] });
}

/** coins paid since the player last looked at the town; they fly into the wallet there */
let unseen = 0;
export const takeUnseen = () => { const n = unseen; unseen = 0; return n; };

/** Pay coins and materials. Returns a short "+30 🪙 +3 🌸" line. */
export function pay(coins: number, mat: Partial<Materials> = {}): string {
  S.coins += coins; unseen += coins;
  const parts = coins ? [`+${coins} 🪙`] : [];
  for (const [k, n] of Object.entries(mat) as [keyof Materials, number][]) { S.mat[k] += n; if (n) parts.push(`+${n} ${MAT_ICON[k]}`); }
  save(); emit("wallet");
  return parts.join("  ");
}

/** Mark a place's daily puzzle finished, once, and keep the streak going. */
export function finish(place: string) {
  const p = progress(place);
  if (p.done) return false;
  p.done = true;
  restoreNext(); // the town gets something back
  const today = dayKey(), gap = S.streak.last ? daysBetween(S.streak.last, today) : 99;
  if (gap === 1) S.streak.count++;
  else if (gap !== 0) S.streak.count = 1;
  S.streak.last = today;
  save(); emit("done", place); emit("wallet");
  return true;
}
