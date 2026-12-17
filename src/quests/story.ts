// The story quests: who asks, what they need, the puzzles that make up each one, and what the town gets back.
// A finished quest's id goes in S.built, which is also what makes its reward appear on the map.
import { S, type Materials } from "../core/save";

export interface Quest {
  id: string; name: string; icon: string; giver: string;
  needs?: string; locked?: string;
  ask: string[]; // what the giver says when you can help
  thanks: string;
  steps: { level: string; label: string }[];
  coins: number; mat?: Partial<Materials>;
  back: string; // toast when it appears in town
  spot: [number, number]; // where on the map
}
export const QUESTS: Quest[] = [
  { id: "bridge", name: "Mend the Bridge", icon: "🌉", giver: "builder", spot: [4, 12.5], coins: 100,
    ask: ["The storm took the old bridge right down the middle.", "I’ve got the blueprints. Help me spell it back together?"], thanks: "Solid as a rock! Well, solid as a lot of rocks.",
    steps: [{ level: "bridge", label: "Repair the bridge" }], back: "The bridge is back!" },
  { id: "cafe", name: "Rosie’s Lattes", icon: "☕", giver: "rosie", spot: [16, 7], coins: 120, mat: { flour: 3 }, needs: "bridge", locked: "My beans and milk are stuck on the far side of the river. Once the bridge is mended, I’ll need you!",
    ask: ["The bridge is open! My deliveries can finally get through.", "Help me bring in the beans and the milk, and we’ll make lattes for the whole town."], thanks: "Best latte foam in the valley, and you helped pour it.",
    steps: [{ level: "beans", label: "Deliver the beans" }, { level: "milk", label: "Deliver the milk" }, { level: "lattes", label: "Make the lattes" }], back: "Rosie’s café is open!" },
  { id: "crop", name: "Posy’s Lost Flowers", icon: "🌷", giver: "posy", spot: [8.5, 18], coins: 100, mat: { petals: 6 },
    ask: ["My flower field… the storm washed the whole crop away.", "I saved one little bag of seeds. Will you help me grow them?"], thanks: "Every color came back! I counted. Twice.",
    steps: [{ level: "seeds", label: "Sow the seeds" }, { level: "petals", label: "Bring them into bloom" }], back: "Posy’s flowers are back!" },
  { id: "doghouse", name: "Find Biscuit", icon: "🐾", giver: "builder", spot: [20.5, 17.5], coins: 120, mat: { paper: 3 },
    ask: ["Have you seen my dog, Biscuit? The thunder scared him off, and it smashed his favorite house.", "If we find his trail and rebuild that house, I know he’ll come home."], thanks: "Look at that tail go! Thank you for finding him.",
    steps: [{ level: "barked", label: "Follow his trail" }, { level: "house", label: "Rebuild his house" }], back: "Biscuit is home!" },
];
export const questById = (id: string) => QUESTS.find(q => q.id === id)!;
export const levelDone = (level: string) => !!S.puzzles["level:" + level]?.done;
export type QuestState = "locked" | "open" | "done";
export const questState = (q: Quest): QuestState => (S.built.includes(q.id) ? "done" : q.needs && !S.built.includes(q.needs) ? "locked" : "open");
/** the next puzzle to play in a quest */
export const nextStep = (q: Quest) => q.steps.find(s => !levelDone(s.level)) ?? q.steps[q.steps.length - 1];
export const questOfLevel = (level: string) => QUESTS.find(q => q.steps.some(s => s.level === level));
/** a villager's open quest, if they have one (the first, if they have two) */
export const questFrom = (villager: string) => QUESTS.find(q => q.giver === villager && questState(q) === "open");
