// Honey's Bakery, the daily honeycomb: seven letters, every word uses the middle one, letters may repeat, 4+ letters.
// It plays in the shared puzzle screen (places/level). Every word bakes something for the shelves.
import { progress } from "../../quests/rewards";
import { hiveDay } from "../../words/generators/hive";
import type { Level } from "../level/levels";
import { points } from "../level/logic";

const GOAL = 0.3; // the share of all the everyday words' points that fills the third star
export function dailyBakery(day: string): Level {
  const hv = hiveDay(day), must = hv.center.toLowerCase();
  const L: Level = { id: "bakery", daily: day, kind: "hive", title: "Honey’s Bakery", giver: "honey", letters: hv.outer.join("").toLowerCase() + must, must, words: hv.common, secrets: {}, time: 300, art: "cafe", pays: { coins: 30, mat: { flour: 3 } },
    goal: `Every word needs the golden ${hv.center}. Let’s fill these shelves!`, aim: "fill the bakery shelves", won: ["Golden and fresh!", "The whole town can smell it."] };
  const total = L.words.reduce((n, w) => n + points(L, w), 0);
  L.stars = [1, 2, 3].map(k => Math.max(k, Math.round((total * GOAL * k) / 300)) * 100);
  return L;
}
export const bakeryStatus = () => { const P = progress("bakery"); return P.done ? "done" : P.found.length ? `${P.found.length} words` : "new"; };
