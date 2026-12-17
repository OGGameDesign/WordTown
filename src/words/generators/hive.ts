// The Bakery's hive (a Spelling Bee-style puzzle): seven letters, one in the middle that every word must use.
// Words are 4+ letters, letters may repeat, and a word using all seven is the baker's "special of the day".
import { seeded, shuffle } from "../../core/rng";
import { dict, distinct, isCommon, wordsFrom } from "../dict";

export interface HivePuzzle {
  center: string; // UPPERCASE
  outer: string[]; // six UPPERCASE letters
  words: string[]; // every accepted word
  common: string[]; // what the stars are measured against
  pangrams: string[]; // common words using all seven letters
}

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
      const p: HivePuzzle = {
        center: c.toUpperCase(),
        outer: shuffle(r, set.filter(x => x !== c)).map(x => x.toUpperCase()),
        words, common, pangrams,
      };
      if (common.length >= 20 && common.length <= 60 && pangrams.length) return p;
      if (!best || (pangrams.length && Math.abs(common.length - 35) < Math.abs(best.common.length - 35))) best = p;
    }
  }
  return best!;
}
