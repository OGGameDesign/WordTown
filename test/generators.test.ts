import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { initDict, isCommon, isValid } from "../src/words/dict";
import { floristDay, FLORIST_ROUNDS } from "../src/words/generators/wheel";
import { hiveDay } from "../src/words/generators/hive";
import { rng, hash } from "../src/core/rng";
import { daysBetween } from "../src/core/date";

beforeAll(() => initDict(readFileSync(new URL("../public/words.txt", import.meta.url), "utf8")));

const days = (n: number) => Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.UTC(2027, 0, 1 + i));
  return d.toISOString().slice(0, 10);
});

describe("core", () => {
  it("rng and hash are stable", () => {
    expect(hash("2026-12-14:bakery")).toBe(hash("2026-12-14:bakery"));
    const a = rng(42), b = rng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("daysBetween", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
  });
});

describe("florist wheel, a year of days", () => {
  it("is the same for the same day", () => {
    expect(floristDay("2027-05-05").map(p => p.letters)).toEqual(floristDay("2027-05-05").map(p => p.letters));
  });
  it.each(days(365).filter((_, i) => i % 3 === 0))("%s meets its rules", day => {
    const rounds = floristDay(day);
    rounds.forEach((p, i) => {
      expect(p.letters.length).toBe(FLORIST_ROUNDS[i].len);
      expect(isCommon(p.root)).toBe(true);
      expect(p.common.length).toBeGreaterThanOrEqual(FLORIST_ROUNDS[i].target);
      expect(p.target).toBe(FLORIST_ROUNDS[i].target);
      p.common.forEach(w => expect(isValid(w)).toBe(true));
    });
  });
});

describe("bakery hive, a year of days", () => {
  it.each(days(365).filter((_, i) => i % 3 === 0))("%s meets its rules", day => {
    const h = hiveDay(day);
    expect(h.outer.length).toBe(6);
    expect(h.pangrams.length).toBeGreaterThan(0);
    expect(h.common.length).toBeGreaterThanOrEqual(20);
    expect(h.common.length).toBeLessThanOrEqual(60);
    h.words.forEach(w => expect(w.includes(h.center.toLowerCase())).toBe(true));
  });
});
