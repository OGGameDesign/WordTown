// The ground: meadow, brick streets with stone kerbs, the river and the island's edge. Painted once to a big
// canvas (it only changes with the season); just the water's glints move.
import { rng } from "../core/rng";
import type { Season } from "../core/date";
import { INK } from "./ink";
import { iso, lerpP, poly, shade, up, type P } from "./iso";
import { N, terrain, type Terrain } from "./map";
type Ctx = CanvasRenderingContext2D;

const GRASS: Record<Season, [string, string, string]> = { // base, light, dark
  spring: ["#8fd448", "#b4e85c", "#6fbb3a"], summer: ["#84cf3f", "#abe352", "#62b234"],
  autumn: ["#b5c843", "#d8d95a", "#94a834"], winter: ["#8fcf68", "#b5e38a", "#6db455"],
};
const BRICK = ["#eeb793", "#e2a27f", "#f5c8a6", "#d99377"], PLAZA = ["#f8dcb0", "#f1cc98", "#fce8c6", "#ecc08a"];
const S = 2, D = 36, X0 = iso(0, N).x - 12, Y0 = -12, GW = iso(N, 0).x - iso(0, N).x + 24, GH = iso(N, N).y + D + 24;

const isPath = (t?: Terrain) => t === "path" || t === "plaza" || t === "bridge";
const isWater = (t?: Terrain) => t === "water" || t === "bridge";
/** edges of the area where `inside` holds, leaving out the map's own border */
function edges(inside: (t?: Terrain) => boolean): [P, P][] {
  const out: [P, P][] = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
    if (!inside(terrain[x][y])) continue;
    const T = iso(x, y), R = iso(x + 1, y), B = iso(x + 1, y + 1), L = iso(x, y + 1);
    for (const [a, b, n] of [[T, R, terrain[x][y - 1]], [R, B, terrain[x + 1]?.[y]], [B, L, terrain[x][y + 1]], [L, T, terrain[x - 1]?.[y]]] as [P, P, Terrain | undefined][]) if (n && !inside(n)) out.push([a, b]);
  }
  return out;
}

function paint(c: Ctx, season: Season) {
  const r = rng(99), g = GRASS[season];
  const any = () => iso(r() * N, r() * N);
  cliffs(c);
  const isle = [iso(0, 0), iso(N, 0), iso(N, N), iso(0, N)];
  poly(c, isle, g[0], INK, 4);
  c.save(); c.beginPath(); isle.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.clip();
  for (let i = 0; i < 170; i++) { // soft patches of light and shade
    const p = any(); c.globalAlpha = 0.28; c.fillStyle = g[1 + (i & 1)];
    c.beginPath(); c.ellipse(p.x, p.y, 25 + r() * 55, 10 + r() * 22, 0, 0, 7); c.fill();
  }
  c.globalAlpha = 1; c.lineCap = "round";
  for (let i = 0; i < 900; i++) { // tufts and tiny flowers
    const p = any();
    if (i % 5 === 0 && season !== "winter") { c.fillStyle = ["#fff", "#ffd84d", "#ff9cc2"][i % 3]; for (const [a, b] of [[-1.4, 0], [1.4, 0], [0, -1.2], [0, 1.2]]) { c.beginPath(); c.arc(p.x + a, p.y + b, 1.1, 0, 7); c.fill(); } continue; }
    c.strokeStyle = g[i & 1 ? 2 : 1]; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(p.x - 2, p.y); c.lineTo(p.x - 3.5, p.y - 4); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - 5.5); c.moveTo(p.x + 2, p.y); c.lineTo(p.x + 3.5, p.y - 4); c.stroke();
  }
  if (season === "winter") for (let i = 0; i < 80; i++) { // a light dusting, so the town stays bright
    const p = any(), w = 6 + r() * 11, lumps = Array.from({ length: 5 }, () => [(r() - 0.5) * w * 2.6, (r() - 0.5) * w * 0.7, w * (0.6 + r() * 0.5)]);
    for (const [dy, col] of [[2, "#bfdde8"], [0, "#fbfeff"]] as const) { c.fillStyle = col; for (const [x, y, q] of lumps) { c.beginPath(); c.ellipse(p.x + x, p.y + y + dy, q, q * 0.42, 0, 0, 7); c.fill(); } }
  }

  // the river
  const bank = edges(isWater);
  stroke(c, bank, INK, 9); stroke(c, bank, "#b9a58f", 6.5);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (isWater(terrain[x][y])) poly(c, [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], "#2c9fe6", "#2c9fe6", 1);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (isWater(terrain[x][y])) for (let k = 0; k < 3; k++) {
    const p = iso(x + 0.15 + r() * 0.7, y + 0.15 + r() * 0.7); c.globalAlpha = 0.6; c.fillStyle = k ? "#59c4f7" : "#1c86d1"; c.beginPath(); c.ellipse(p.x, p.y, 9 + r() * 10, 2 + r() * 2.5, 0.35, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  for (const [a, b] of bank) for (let k = 0; k < 3; k++) { // stones along the bank
    const p = lerpP(a, b, (k + 0.2 + r() * 0.5) / 3), s = 4 + r() * 3.5;
    c.fillStyle = INK; c.beginPath(); c.ellipse(p.x, p.y - 1, s + 1.3, s * 0.68 + 1.3, 0, 0, 7); c.fill();
    c.fillStyle = "#a796a6"; c.beginPath(); c.ellipse(p.x, p.y - 1, s, s * 0.68, 0, 0, 7); c.fill();
    c.fillStyle = "#d8cbd0"; c.beginPath(); c.ellipse(p.x - s * 0.2, p.y - 1 - s * 0.2, s * 0.6, s * 0.36, 0, 0, 7); c.fill();
  }

  // brick streets
  const kerb = edges(isPath).filter(([a, b]) => !bank.some(([p, q]) => (p.x === a.x && p.y === a.y && q.x === b.x && q.y === b.y) || (p.x === b.x && p.y === b.y && q.x === a.x && q.y === a.y)));
  stroke(c, kerb, INK, 8);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
    const t = terrain[x][y]; if (t !== "path" && t !== "plaza") continue;
    const T = iso(x, y), pts = [T, iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], pal = t === "plaza" ? PLAZA : BRICK, gap = shade(pal[3], -0.25);
    poly(c, pts, gap, gap, 1);
    c.save(); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.clip();
    c.transform(32, 16, -32, 16, T.x, T.y);
    const R = rng(x * 97 + y * 1013);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { c.fillStyle = pal[(R() * 4) | 0]; c.beginPath(); c.roundRect(i * 0.5 + (j & 1) * 0.25 + 0.022, j * 0.25 + 0.022, 0.456, 0.206, 0.05); c.fill(); }
    c.restore();
  }
  for (const [a, b] of kerb) for (let k = 0; k < 3; k++) { c.lineCap = "round"; c.strokeStyle = ["#e6dcd2", "#d2c5bd", "#f1e9e0"][k]; c.lineWidth = 4.6; const p = lerpP(a, b, k / 3 + 0.07), q = lerpP(a, b, k / 3 + 0.26); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
  c.restore();
}
function stroke(c: Ctx, es: [P, P][], col: string, w: number) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); for (const [a, b] of es) { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } c.stroke(); }

function cliffs(c: Ctx) {
  const r = rng(5);
  poly(c, [iso(0, N), iso(N, N), iso(N, 0), up(iso(N, 0), -D), up(iso(N, N), -D), up(iso(0, N), -D)], "#a8683c", INK, 5);
  const side = (a: P, b: P, col: string, wet: boolean) => {
    poly(c, [a, b, up(b, -D), up(a, -D)], wet ? "#1f8fd6" : col, wet ? "#1f8fd6" : col, 1);
    if (wet) { c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 2.5; for (let k = 1; k < 4; k++) { const p = lerpP(a, b, k / 4); c.beginPath(); c.moveTo(p.x, p.y + 4); c.lineTo(p.x, p.y + D - 4 - r() * 12); c.stroke(); } return; }
    for (let k = 0; k < 3; k++) { const p = lerpP(a, b, r()), y = p.y + 13 + r() * (D - 19); c.fillStyle = shade(col, k ? -0.18 : 0.2); c.beginPath(); c.ellipse(p.x, y, 5 + r() * 4, 2.6, 0, 0, 7); c.fill(); }
    c.fillStyle = "#62b234"; c.beginPath(); c.moveTo(a.x, a.y); // turf hanging over the edge
    for (let k = 0; k <= 4; k++) { const p = lerpP(a, b, k / 4); c.lineTo(p.x, p.y + (k & 1 ? 12 : 6)); }
    c.lineTo(b.x, b.y); c.fill();
  };
  for (let i = 0; i < N; i++) { side(iso(i, N), iso(i + 1, N), "#b97543", isWater(terrain[i][N - 1])); side(iso(N, i), iso(N, i + 1), "#94572f", isWater(terrain[N - 1][i])); }
}

let sheet: { season: Season; cv: HTMLCanvasElement } | null = null;
export function drawGround(c: Ctx, season: Season, t: number) {
  if (sheet?.season !== season) {
    const cv = document.createElement("canvas"); cv.width = GW * S; cv.height = GH * S;
    const g = cv.getContext("2d")!; g.setTransform(S, 0, 0, S, -X0 * S, -Y0 * S); paint(g, season);
    sheet = { season, cv };
  }
  c.drawImage(sheet.cv, X0, Y0, GW, GH);
  c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.8; c.lineCap = "round";
  c.beginPath();
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (isWater(terrain[x][y])) {
    const p = iso(x + 0.5, y + 0.5), s = Math.sin(t * 0.9 + x * 2 + y * 1.7) * 5;
    c.moveTo(p.x - 9 + s, p.y + (y % 3) * 3); c.quadraticCurveTo(p.x - 3 + s, p.y - 4 + (y % 3) * 3, p.x + 4 + s, p.y + (y % 3) * 3);
  }
  c.stroke();
}
