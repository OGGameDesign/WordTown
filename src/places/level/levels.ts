// Every painted wheel puzzle: its letters, its words, and the bit of story around it. Three kinds:
// "list" (find words, fill the stars), "orders" (one word per clue), "grid" (a small crossword),
// "hive" (Honey's honeycomb) and "count" (find any `target` words, for Posy's flower).
import type { Materials } from "../../core/save";
import type { GameId } from "../../ui/games";
import { crosswordDay, layout, type Grid } from "../../words/generators/crossword";

export interface Level {
  id: string; title: string; giver: string; kind: "list" | "orders" | "grid" | "hive" | "count";
  letters: string;
  /** a seventh letter in the middle of the wheel, also last in `letters`: words using it score double */
  center?: string;
  /** hive: the letter every word needs, last in `letters` */
  must?: string;
  target?: number;
  words: string[];
  secrets: Record<string, string>;
  clues?: Record<string, [who: string, clue: string]>;
  /** growing words: each adds one letter to the one before. The last of each chain is a secret word. */
  chains?: string[][];
  grid?: Grid;
  stars?: number[];
  time: number;
  goal: string; // what the helper says at the start, and the "How to play" aim
  aim: string;
  won: [title: string, line: string];
  art: string; // backdrop
  daily?: string; // the day, for a daily level
  pays?: { coins: number; mat: Partial<Materials> }; // for finishing a daily
  part?: [n: number, of: number];
  next?: string; // button to the next part of a daily
  plant?: (progress: number) => HTMLImageElement | null;
}

const list = (l: Omit<Level, "kind">): Level => ({ kind: "list", ...l });
const grow = ({ chains, clues, ...l }: Omit<Level, "kind" | "words" | "secrets" | "clues"> & { chains: string[][]; clues: string[] }): Level =>
  list({ ...l, chains, words: chains.flatMap(c => c.slice(0, -1)), secrets: Object.fromEntries(chains.map((c, i) => [c[c.length - 1], clues[i]])) });
const HOUSE = layout(["timber", "tribe", "merit", "timer", "trim", "bite", "item", "tire", "term", "time"], 8);
const ORDERS: Level["clues"] = {
  late: ["Pip", "The opposite of early"], seat: ["Mayor Rowan", "Somewhere to sit down"], teas: ["Saffron", "Other hot drinks, in pots"], salt: ["Honey", "A pinch goes in the caramel"],
  east: ["Bramble", "Where the sun comes up"], tales: ["Inky", "Stories told by the fire"], taste: ["Moss", "What your tongue does"], latest: ["Quill", "The newest news"],
};

export const LEVELS: Level[] = [
  list({ id: "bridge", title: "Mend the Bridge", giver: "clerk", letters: "spanrd", time: 180, art: "bridge", stars: [800, 1600, 2400],
    words: ["and", "nap", "pad", "pan", "ran", "rap", "sad", "spa", "darn", "naps", "pads", "pans", "raps", "sand"],
    secrets: { span: "What a bridge does to a river", snap: "The sound the old planks made" },
    goal: "Build words to repair the bridge!", aim: "mend the bridge", won: ["Bridge mended!", "Carts can cross the river again."] }),
  list({ id: "beans", title: "Bean Delivery", giver: "rosie", letters: "beans", time: 150, art: "cafe",
    words: ["ban", "nab", "sea", "bans", "base", "bean", "nabs", "sane"], secrets: { beans: "What the cart is carrying" },
    goal: "Every word rolls the bean cart closer!", aim: "bring the beans to the café", won: ["Beans delivered!", "The whole square smells of coffee."] }),
  list({ id: "milk", title: "Milk Run", giver: "rosie", letters: "milkes", time: 180, art: "cafe",
    words: ["lie", "elks", "isle", "like", "lime", "mile", "silk", "slim", "likes", "limes", "miles"], secrets: { milk: "What the cows sent", smile: "What a warm latte gives you" },
    goal: "Quick, before the milk gets warm!", aim: "bring the milk to the café", won: ["Milk delivered!", "Cold, creamy and right on time."] }),
  { id: "lattes", kind: "orders", title: "Latte Rush", giver: "rosie", letters: "lattes", time: 240, art: "cafe", words: Object.keys(ORDERS), secrets: {}, clues: ORDERS,
    goal: "A full house! Solve a clue to pour that latte.", aim: "serve all eight customers", won: ["Everyone’s served!", "Rosie’s café is open again."] },
  grow({ id: "seeds", title: "Sow the Seeds", giver: "posy", letters: "earths", time: 180, art: "florist",
    chains: [["ear", "hear", "heart"], ["ash", "rash", "trash"], ["are", "hare", "share"], ["tea", "tear", "tears"], ["eat", "heat", "heats"]],
    clues: ["What you put into a garden", "What the storm left everywhere", "What good neighbors do", "Happy ones, when it all grows back", "Warms up, like soil in the sun"],
    goal: "Add one letter at a time, and watch my seeds grow!", aim: "fill the bed with flowers", won: ["All planted!", "Five big flowers, and little green sprouts row after row."] }),
  grow({ id: "petals", title: "Into Bloom", giver: "posy", letters: "petals", time: 210, art: "florist",
    chains: [["ate", "late", "plate"], ["pat", "past", "paste"], ["sea", "seal", "steal"], ["lap", "leap", "leaps"], ["eat", "east", "least"]],
    clues: ["It holds a slice of cake", "It sticks paper together", "Take without asking", "Big jumps, like a frog’s", "The opposite of most"],
    goal: "Those sprouts are ready to open. Grow more words!", aim: "bring the whole field into bloom", won: ["In full bloom!", "Posy has her flowers back."] }),
  list({ id: "barked", title: "Follow the Bark", giver: "builder", letters: "barked", time: 180, art: "meadow",
    words: ["bad", "ear", "red", "bake", "bead", "bear", "dear", "rake", "read", "baker", "beard", "bread", "break"], secrets: { bark: "The sound coming from the woods", dark: "How the sky went when he ran" },
    goal: "Listen… was that Biscuit? Follow the paw prints!", aim: "follow the trail to the end", won: ["There he is!", "He’s hiding in the bushes, and he won’t come out. He needs his house back."] }),
  { id: "house", kind: "grid", title: "Biscuit’s House", giver: "builder", letters: "timber", time: 240, art: "meadow", words: HOUSE.placed.map(p => p.word), secrets: {}, grid: HOUSE,
    goal: "Each word in the plan is another piece of his house!", aim: "fill in the plan and build the house", won: ["Biscuit’s home!", "One look at his old house and he came running."] },
];
export const gameOf = (l: Level): GameId => (l.chains ? "grow" : ({ list: "wheel", orders: "orders", grid: "crossword", hive: "hive", count: "flower" } as const)[l.kind]);
export const levelById = (id: string) => LEVELS.find(l => l.id === id)!;

export function dailyCrossword(day: string): Level {
  const { letters, center, grid } = crosswordDay(day);
  return { id: "crossword", daily: day, kind: "grid", title: "Inky’s Crossword", giver: "clerk", letters, center, grid, words: grid.placed.map(p => p.word), secrets: {}, time: 300, art: "square", pays: { coins: 30, mat: { ink: 3 } },
    goal: `Today’s crossword! Words with the golden ${center.toUpperCase()} score double.`, aim: "fill in the whole crossword", won: ["Crossword complete!", "Inky has ticked it off. Twice."] };
}
