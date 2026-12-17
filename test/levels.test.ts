import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { initDict, isValid } from "../src/words/dict";
import { dailyCrossword, LEVELS, levelById, type Level } from "../src/places/level/levels";
import { allWords, freshState, hint, points, progressOf, scoreOf, spellable, starsOf, submit } from "../src/places/level/logic";
import { dailyBakery } from "../src/places/bakery/bakery";
import { floristRound } from "../src/places/florist/florist";
import { QUESTS } from "../src/quests/story";
import { dailyOrder } from "../src/quests/daily";
import { VILLAGERS } from "../src/people/villagers";

beforeAll(() => initDict(readFileSync(new URL("../public/words.txt", import.meta.url), "utf8")));
function check(l: Level) {
  const all = allWords(l);
  expect(new Set(all).size).toBe(all.length);
  for (const w of all) { expect(spellable(w, l.letters), w).toBe(true); expect(isValid(w), w).toBe(true); }
  const s = freshState(l);
  l.words.forEach(w => submit(l, s, w, isValid));
  if (l.kind === "list") Object.keys(l.secrets).forEach(w => submit(l, s, w, isValid));
  expect(starsOf(l, s)).toBe(3); expect(progressOf(l, s)).toBe(1);
  if (l.center) { // the golden letter is last, appears once, and helps some words but not all
    expect(l.letters.length).toBe(7); expect(l.letters.indexOf(l.center)).toBe(6);
    const n = l.words.filter(w => w.includes(l.center!)).length; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThan(l.words.length);
  }
  if (l.grid) { // crossing letters agree, and every run of letters is a listed word
    const g = new Map<string, string>();
    for (const p of l.grid.placed) [...p.word].forEach((ch, i) => { const k = p.down ? `${p.c},${p.r + i}` : `${p.c + i},${p.r}`; expect(g.get(k) ?? ch).toBe(ch); g.set(k, ch); });
    for (const down of [false, true]) for (let a = 0; a < 9; a++) {
      let run = ""; for (let b = 0; b <= 9; b++) { const ch = g.get(down ? `${a},${b}` : `${b},${a}`); if (ch) run += ch; else { if (run.length > 1) expect(l.words).toContain(run); run = ""; } }
    }
  }
}
describe("story levels", () => {
  it.each(LEVELS.map(l => [l.id, l] as const))("%s is solvable", (_, l) => check(l));
  it("every growing word is the one before it plus one letter", () => {
    const chains = LEVELS.flatMap(l => l.chains ?? []); expect(chains.length).toBe(10);
    for (const c of chains) for (let i = 1; i < c.length; i++) expect([...c[i]].some((_, n) => c[i].slice(0, n) + c[i].slice(n + 1) === c[i - 1]), c.join()).toBe(true);
  });
  it("the doghouse plan has eight pieces", () => expect(levelById("house").words.length).toBe(8));
  it("quests point at real levels and people", () => { for (const q of QUESTS) { expect(VILLAGERS.some(v => v.id === q.giver)).toBe(true); for (const s of q.steps) expect(levelById(s.level), s.level).toBeTruthy(); } });
});
it("a year of daily crosswords is solvable", () => {
  for (let i = 0; i < 365; i++) check(dailyCrossword(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)));
}, 60000);
it("a year of bakery hives and flower wheels can be finished", () => {
  for (let i = 0; i < 365; i++) {
    const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), b = dailyBakery(day), s = freshState(b);
    for (const w of b.words) expect(submit(b, s, w, isValid), w).toMatch(/word|secret/);
    expect(starsOf(b, s)).toBe(3); expect(b.stars![0]).toBeLessThan(b.stars![1]); expect(b.stars![1]).toBeLessThan(b.stars![2]);
    const f = floristRound(day)!, t = freshState(f);
    expect(allWords(f).length).toBeGreaterThanOrEqual(f.target!);
    allWords(f).slice(0, f.target!).forEach(w => submit(f, t, w, isValid)); expect(progressOf(f, t)).toBe(1); expect(starsOf(f, t)).toBe(3);
  }
}, 60000);
it("the hive wants its middle letter, and letters can repeat", () => {
  const l: Level = { ...dailyBakery("2027-01-01"), letters: "ibotman", must: "n" }, s = freshState(l);
  expect(["ban", "boat", "noon", "noon", "ambition"].map(w => submit(l, s, w, isValid))).toEqual(["short", "unknown", "word", "repeat", "secret"]);
  expect(scoreOf(l, s)).toBe(600);
});
it("every daily quest gets a turn at going first", () => {
  expect(new Set(Array.from({ length: 30 }, (_, i) => dailyOrder(`2027-03-${String(i + 1).padStart(2, "0")}`)[0])).size).toBe(3);
});
it("the golden letter doubles a word, bonus words too", () => {
  const l: Level = { ...levelById("bridge"), center: "d" };
  expect([points(l, "sand"), points(l, "span"), points(l, "nap"), points(l, "dar")]).toEqual([400, 500, 100, 100]);
});
it("judges words, and hints never give a whole one", () => {
  const l = levelById("bridge"), s = freshState(l);
  expect(["an", "sand", "sand", "span", "spar", "cart", "nana", "psn"].map(w => submit(l, s, w, isValid))).toEqual(["short", "word", "repeat", "secret", "bonus", "unknown", "unknown", "unknown"]);
  expect(scoreOf(l, s)).toBe(750);
  while (hint(l, s)); expect(s.hints).toBe(0);
  for (const [w, n] of Object.entries(s.shown)) expect(n).toBeLessThan(w.length);
});
