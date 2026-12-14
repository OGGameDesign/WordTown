// The Bakery's hive (a Spelling Bee-style puzzle): seven letters, one in the middle that every word must use.
// Words are 4+ letters, letters may repeat, and a word using all seven is the baker's "special of the day".
import { seeded, shuffle } from "../../core/rng";
import { dict, distinct, isCommon, wordsFrom } from "../dict";

export interface HivePuzzle {
  center: string; // UPPERCASE
  outer: string[]; // six UPPERCASE letters
  words: string[]; // every accepted word
  common: string[]; // what the ranks are measured against
  pangrams: string[]; // common words using all seven letters
  maxScore: number;
}

export const hiveScore = (w: string, letters: string) =>
  (w.length === 4 ? 1 : w.length) + (distinct(w) === 7 && [...letters.toLowerCase()].every(c => w.includes(c)) ? 7 : 0);

export function hiveDay(day: string): HivePuzzle {
  const r = seeded(day, "bakery");
  const D = dict();
  const roots: string[] = [];
  for (const [len, ws] of D.commonByLen) if (len >= 7) for (const w of ws) if (distinct(w) === 7 && !w.includes("s")) roots.push(w);
  roots.sort();
  let best: HivePuzzle | null = null;
  for (let tries = 0; tries < 80; tries++) {
    const root = roots[Math.floor(r() * roots.length)];
    const set = [...new Set(root)];
    for (const c of shuffle(r, set)) {
      const words = wordsFrom(set.join(""), { minLen: 4, multiset: false, must: c });
      const common = words.filter(isCommon);
      const pangrams = common.filter(w => distinct(w) === 7);
      const letters = set.join("");
      const p: HivePuzzle = {
        center: c.toUpperCase(),
        outer: shuffle(r, set.filter(x => x !== c)).map(x => x.toUpperCase()),
        words, common, pangrams,
        maxScore: common.reduce((a, w) => a + hiveScore(w, letters), 0),
      };
      if (common.length >= 20 && common.length <= 60 && pangrams.length) return p;
      if (!best || (pangrams.length && Math.abs(common.length - 35) < Math.abs(best.common.length - 35))) best = p;
    }
  }
  return best!;
}

export const HIVE_RANKS: [string, number][] = [
  ["Dough", 0], ["Rising", 0.05], ["Kneaded", 0.12], ["Proofed", 0.22], ["Golden", 0.35],
  ["Fresh Batch", 0.5], ["Baker’s Dozen", 0.7], ["Master Baker", 1],
];
