// Small crosswords: lay words out so that each one crosses the rest, in a grid no bigger than SIZE each way.
import { pick, seeded, shuffle } from "../../core/rng";
import { dict, wordsFrom } from "../dict";
export interface Placed { word: string; c: number; r: number; down: boolean }
export interface Grid { w: number; h: number; placed: Placed[] }
export const SIZE = 9;

export function layout(words: string[], want: number): Grid {
  const cells = new Map<string, string>(), placed: Placed[] = [], key = (c: number, r: number) => `${c},${r}`;
  const at = (p: Placed, i: number): [number, number] => (p.down ? [p.c, p.r + i] : [p.c + i, p.r]);
  const bounds = (extra?: Placed) => {
    const ps = extra ? [...placed, extra] : placed;
    const c0 = Math.min(...ps.map(p => p.c)), r0 = Math.min(...ps.map(p => p.r));
    return { c0, r0, w: Math.max(...ps.map(p => at(p, p.word.length - 1)[0])) - c0 + 1, h: Math.max(...ps.map(p => at(p, p.word.length - 1)[1])) - r0 + 1 };
  };
  const crossings = (p: Placed): number => { // 0 = doesn't fit
    let n = 0;
    const [bc, br] = at(p, -1), [ec, er] = at(p, p.word.length);
    if (cells.has(key(bc, br)) || cells.has(key(ec, er))) return 0;
    for (let i = 0; i < p.word.length; i++) {
      const [c, r] = at(p, i), x = cells.get(key(c, r));
      if (x) { if (x !== p.word[i]) return 0; n++; }
      else if (p.down ? cells.has(key(c - 1, r)) || cells.has(key(c + 1, r)) : cells.has(key(c, r - 1)) || cells.has(key(c, r + 1))) return 0;
    }
    return n === p.word.length ? 0 : n;
  };
  const put = (p: Placed) => { placed.push(p); [...p.word].forEach((ch, i) => cells.set(key(...at(p, i)), ch)); };
  put({ word: words[0], c: 0, r: 0, down: false });
  let rest = words.slice(1), went = true;
  while (went && placed.length < want) { // go round again: a later word can make room for an earlier one
    went = false;
    for (const word of rest) {
      if (placed.length >= want) break;
      let best: Placed | null = null, score = -1e9;
      for (const [k, ch] of cells) {
        const [c, r] = k.split(",").map(Number);
        for (let i = 0; i < word.length; i++) if (word[i] === ch) for (const down of [false, true]) {
          const p: Placed = { word, c: down ? c : c - i, r: down ? r - i : r, down }, n = crossings(p); if (!n) continue;
          const b = bounds(p); if (b.w > SIZE || b.h > SIZE) continue;
          const s = n * 12 - b.w * b.h; if (s > score) { score = s; best = p; }
        }
      }
      if (best) { put(best); went = true; }
    }
    rest = rest.filter(w => !placed.some(p => p.word === w));
  }
  const b = bounds();
  return { w: b.w, h: b.h, placed: placed.map(p => ({ ...p, c: p.c - b.c0, r: p.r - b.r0 })) };
}

/** Today's crossword: seven different letters, seven or eight crossing words. The same for everyone on the same day.
 *  The middle letter comes last in `letters`; some of the words use it, but never all of them. */
export function crosswordDay(day: string): { letters: string; center: string; grid: Grid } {
  const r = seeded(day, "crossword"), d = dict(), roots = d.commonByLen.get(7)!.filter(w => new Set(w).size === 7);
  for (let i = 0; i < 400; i++) {
    const root = pick(r, roots), words = wordsFrom(root).filter(w => d.common.has(w) && w !== root);
    if (words.length < 9 || words.length > 60) continue;
    const grid = layout([root, ...shuffle(r, words).sort((a, b) => Math.min(5, b.length) - Math.min(5, a.length))], 8);
    const uses = (ch: string) => grid.placed.filter(p => p.word.includes(ch)).length;
    const middles = [...root].filter(ch => uses(ch) >= 3 && uses(ch) <= grid.placed.length - 2);
    if (grid.placed.length < 7 || !middles.length) continue;
    const center = pick(r, middles);
    return { letters: shuffle(r, [...root].filter(ch => ch !== center)).join("") + center, center, grid };
  }
  throw new Error("no crossword for " + day);
}
