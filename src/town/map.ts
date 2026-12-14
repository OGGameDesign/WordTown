// The town's layout: terrain for every tile, where each building stands, and the decorations.
// Tile (c, r): c grows toward the lower right of the screen, r toward the lower left.
import { rng } from "../core/rng";

export const N = 24; // the map is N×N tiles

export type Terrain = "grass" | "path" | "plaza" | "water" | "bridge" | "sand" | "soil";

export type Face = "left" | "right"; // the visible wall a door is on: left faces +r, right faces +c

export interface PlaceDef {
  id: string;
  name: string;
  c: number; r: number; w: number; d: number; // footprint
  h: number; // wall height, px
  door: Face;
  /** the path tile in front of the door, where its shopkeeper stands */
  front: [number, number];
  style: BuildingStyle;
  keeper?: string;
  /** "plot" places are open ground (the garden), not buildings */
  kind?: "building" | "plot";
}

export interface BuildingStyle {
  wall: string; trim: string; roof: string; roofDark?: string;
  roofKind: "hip" | "gable";
  roofH: number;
  sign: string; // a short word on the sign
  awning?: [string, string];
  icon: "flower" | "bread" | "paper" | "tea" | "bell" | "leaf" | "home";
}

export const PLACES: PlaceDef[] = [
  {
    id: "hall", name: "Town Hall", c: 11, r: 6, w: 3, d: 3, h: 46, door: "left", front: [12, 9], keeper: "bramble",
    style: { wall: "#f3e2c3", trim: "#8a5a3b", roof: "#4f8fbf", roofKind: "hip", roofH: 30, sign: "HALL", icon: "bell" },
  },
  {
    id: "florist", name: "Posy’s Florist", c: 8, r: 10, w: 2, d: 2, h: 36, door: "left", front: [9, 12], keeper: "posy",
    style: { wall: "#fde3e8", trim: "#b4566f", roof: "#e98aa6", roofKind: "gable", roofH: 24, sign: "FLOWERS", awning: ["#ffffff", "#ec7f9e"], icon: "flower" },
  },
  {
    id: "bakery", name: "Honey’s Bakery", c: 15, r: 10, w: 2, d: 2, h: 36, door: "left", front: [16, 12], keeper: "honey",
    style: { wall: "#fff1cf", trim: "#9a6332", roof: "#d9824a", roofKind: "hip", roofH: 24, sign: "BAKERY", awning: ["#fff6e0", "#e0a248"], icon: "bread" },
  },
  {
    id: "newsstand", name: "The Daily Quill", c: 8, r: 13, w: 2, d: 2, h: 34, door: "right", front: [10, 14], keeper: "quill",
    style: { wall: "#e4eef5", trim: "#3f5f7a", roof: "#6b7fa8", roofKind: "gable", roofH: 22, sign: "NEWS", awning: ["#ffffff", "#6b9ac4"], icon: "paper" },
  },
  {
    id: "teahouse", name: "Poet’s Teahouse", c: 17, r: 5, w: 3, d: 2, h: 32, door: "left", front: [18, 7], keeper: "saffron",
    style: { wall: "#f4ecdc", trim: "#6b3f2a", roof: "#3f6b5a", roofDark: "#2e5244", roofKind: "hip", roofH: 26, sign: "TEA", icon: "tea" },
  },
  {
    id: "garden", name: "Community Garden", c: 14, r: 15, w: 4, d: 4, h: 0, door: "left", front: [13, 16], keeper: "moss", kind: "plot",
    style: { wall: "#8a5a3b", trim: "#5e3a22", roof: "#000000", roofKind: "hip", roofH: 0, sign: "GARDEN", icon: "leaf" },
  },
];

/** villagers' homes: plain houses that are part of the scenery */
export const HOMES: PlaceDef[] = [
  { id: "home-a", name: "A cottage", c: 5, r: 14, w: 2, d: 2, h: 30, door: "right", front: [7, 15],
    style: { wall: "#e9f1df", trim: "#5f7a4a", roof: "#c75b4a", roofKind: "gable", roofH: 22, sign: "", icon: "home" } },
  { id: "home-b", name: "A cottage", c: 19, r: 10, w: 2, d: 2, h: 30, door: "left", front: [20, 12],
    style: { wall: "#f6e7f2", trim: "#7a4a6b", roof: "#8f7ac7", roofKind: "hip", roofH: 22, sign: "", icon: "home" } },
  { id: "home-c", name: "A cottage", c: 5, r: 6, w: 2, d: 2, h: 30, door: "left", front: [6, 8],
    style: { wall: "#fff4dc", trim: "#7a5a3b", roof: "#5aa36b", roofKind: "gable", roofH: 22, sign: "", icon: "home" } },
];

export const terrain: Terrain[][] = [];
export type Deco = { kind: "tree" | "pine" | "bush" | "flowers" | "rock" | "lamp" | "bench" | "fence" | "sign"; c: number; r: number; seed: number; v?: number };
export const decos: Deco[] = [];

const RIVER = (r: number) => (r < 9 ? 2 : r < 16 ? 3 : 2); // the river's first column at row r, two tiles wide
const isRiver = (c: number, r: number) => c === RIVER(r) || c === RIVER(r) + 1;

function build() {
  for (let c = 0; c < N; c++) {
    terrain[c] = [];
    for (let r = 0; r < N; r++) terrain[c][r] = isRiver(c, r) ? "water" : "grass";
  }
  const setPath = (c: number, r: number, t: Terrain = "path") => {
    if (c < 0 || r < 0 || c >= N || r >= N) return;
    terrain[c][r] = terrain[c][r] === "water" ? "bridge" : t;
  };
  for (let c = 0; c < N - 1; c++) setPath(c, 12); // main street, across the river by a bridge
  for (let r = 9; r < N - 1; r++) setPath(12, r); // the north–south street
  for (let c = 10; c <= 14; c++) for (let r = 10; r <= 14; r++) setPath(c, r, "plaza"); // the town square
  for (let c = 13; c <= 18; c++) setPath(c, 9); // to the teahouse
  setPath(18, 7); setPath(18, 8);
  for (let r = 8; r <= 11; r++) setPath(6, r); // from the north cottage to the main street
  for (let c = 7; c <= 11; c++) setPath(c, 15); // from the west cottage to the north–south street
  for (let c = 13; c <= 17; c++) setPath(c, 19); // around the garden
  for (let r = 15; r <= 19; r++) setPath(13, r);
  for (let c = 14; c <= 17; c++) for (let r = 15; r <= 18; r++) terrain[c][r] = "soil";
  for (let r = 0; r < N; r++) for (const c of [RIVER(r) - 1, RIVER(r) + 2]) if (terrain[c]?.[r] === "grass" && (r * 7 + c) % 5 < 2) terrain[c][r] = "sand";

  // decorations, kept off paths, buildings and the area in front of doors
  const taken = new Set<string>();
  const k = (c: number, r: number) => `${c},${r}`;
  for (const p of [...PLACES, ...HOMES]) for (let c = p.c - 1; c <= p.c + p.w; c++) for (let r = p.r - 1; r <= p.r + p.d; r++) taken.add(k(c, r));
  const free = (c: number, r: number) => terrain[c]?.[r] === "grass" && !taken.has(k(c, r));
  const nearPath = (c: number, r: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ["path", "plaza", "bridge"].includes(terrain[c + a]?.[r + b]));
  const R = rng(7);
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) {
    if (!free(c, r) || nearPath(c, r)) continue;
    const edge = Math.min(c, r, N - 1 - c, N - 1 - r);
    const p = R();
    const treeChance = c < 2 ? 0.75 : edge < 2 ? 0.55 : 0.12;
    if (p < treeChance) { decos.push({ kind: R() < (c < 2 || r < 2 ? 0.6 : 0.25) ? "pine" : "tree", c, r, seed: (R() * 1e9) | 0 }); taken.add(k(c, r)); }
    else if (p < treeChance + 0.08) { decos.push({ kind: "bush", c, r, seed: (R() * 1e9) | 0 }); taken.add(k(c, r)); }
    else if (p < treeChance + 0.2) decos.push({ kind: "flowers", c, r, seed: (R() * 1e9) | 0 });
    else if (p < treeChance + 0.23) decos.push({ kind: "rock", c, r, seed: (R() * 1e9) | 0 });
  }
  for (const [c, r] of [[10, 10], [14, 10], [10, 14], [14, 14], [11, 18], [17, 13]] as const) decos.push({ kind: "lamp", c, r, seed: c * 31 + r });
  decos.push({ kind: "bench", c: 10, r: 9, seed: 3 }, { kind: "bench", c: 11, r: 9, seed: 4 });
}
build();

// every door must open onto a path
for (const p of [...PLACES, ...HOMES]) if (!["path", "plaza", "bridge"].includes(terrain[p.front[0]][p.front[1]])) console.warn(`${p.id}: door tile is not a path`);

export const walkable = (c: number, r: number) => ["path", "plaza", "bridge"].includes(terrain[c]?.[r]);
export const placeById = (id: string) => PLACES.find(p => p.id === id)!;
