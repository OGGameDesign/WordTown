// The daily quests. One opens each morning (a different one from day to day); finishing it unlocks the other two.
import { dayKey } from "../core/date";
import { seeded, shuffle } from "../core/rng";
import { S } from "../core/save";
import type { GameId } from "../ui/games";

export type DailyId = "florist" | "bakery" | "crossword";
export const DAILIES: Record<DailyId, { name: string; giver: string; who: string; icon: string; pays: string; game: GameId }> = {
  florist: { name: "Posy’s flower order", giver: "posy", who: "Posy", icon: "💐", pays: "40 🪙 + 3 🌸", game: "flower" },
  bakery: { name: "Honey’s bake", giver: "honey", who: "Honey", icon: "🥐", pays: "30 🪙 + 3 🌾", game: "hive" },
  crossword: { name: "Inky’s crossword", giver: "clerk", who: "Inky", icon: "✏️", pays: "30 🪙 + 3 🖋️", game: "crossword" },
};
export const dailyOrder = (day = dayKey()) => shuffle(seeded(day, "daily-order"), ["florist", "bakery", "crossword"] as DailyId[]);
export const dailyDone = (id: DailyId, day = dayKey()) => !!S.puzzles[`${day}:${id}`]?.done;
export function dailyState(id: DailyId): "locked" | "open" | "done" {
  if (dailyDone(id)) return "done";
  const first = dailyOrder()[0];
  return id === first || dailyDone(first) ? "open" : "locked";
}
export const isDaily = (id: string): id is DailyId => id in DAILIES;
export const dailyFrom = (villager: string) => (Object.keys(DAILIES) as DailyId[]).find(id => DAILIES[id].giver === villager);
