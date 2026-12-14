// The Florist's wheel (Karma Garden's): a few letters on a wheel, spell words from them.
// Each round's letters come from a common "root" word, so there is always one word that uses every letter.
import { pick, seeded, type Rng } from "../../core/rng";
import { dict, isCommon, wordsFrom } from "../dict";

export interface WheelPuzzle {
  letters: string; // UPPERCASE, the tiles on the wheel
  root: string; // a word using every tile
  words: string[]; // every accepted word
  common: string[]; // the common ones: what counts toward the target
  target: number; // words needed to finish the round
}

export interface WheelRules { len: number; minCommon: number; maxCommon: number; target: number }

export function makeWheel(r: Rng, rules: WheelRules, avoid: Set<string> = new Set()): WheelPuzzle {
  const roots = dict().commonByLen.get(rules.len) || [];
  let best: WheelPuzzle | null = null;
  for (let tries = 0; tries < 60; tries++) {
    const root = pick(r, roots);
    if (avoid.has(root) || /(.)\1\1/.test(root)) continue;
    const words = wordsFrom(root, { minLen: 3, multiset: true });
    const common = words.filter(isCommon);
    const p: WheelPuzzle = {
      letters: root.toUpperCase().split("").sort(() => r() - 0.5).join(""),
      root, words, common, target: Math.min(rules.target, common.length),
    };
    if (common.length >= rules.minCommon && common.length <= rules.maxCommon) return p;
    if (!best || Math.abs(common.length - rules.minCommon) < Math.abs(best.common.length - rules.minCommon)) best = p;
  }
  return best!;
}

/** Today's three Florist rounds: seed, growth, bloom (as in Karma Garden). */
export const FLORIST_ROUNDS: WheelRules[] = [
  { len: 5, minCommon: 8, maxCommon: 30, target: 5 },
  { len: 6, minCommon: 12, maxCommon: 45, target: 7 },
  { len: 7, minCommon: 15, maxCommon: 70, target: 9 },
];

export function floristDay(day: string): WheelPuzzle[] {
  const r = seeded(day, "florist");
  const used = new Set<string>();
  return FLORIST_ROUNDS.map(rules => {
    const p = makeWheel(r, rules, used);
    used.add(p.root);
    return p;
  });
}
