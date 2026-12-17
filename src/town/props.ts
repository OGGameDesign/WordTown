// Things the storm broke and the player brings back, and the debris that marks their places until then.
import { rng } from "../core/rng";
import { inked, INK } from "./ink";
import { iso, lerpP, poly, up, type P } from "./iso";
import type { Deco } from "./map";
type Ctx = CanvasRenderingContext2D;
export const oval = (c: Ctx, x: number, y: number, a: number, b: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
export const bar = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, f: string) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
export const bloom = (c: Ctx, x: number, y: number, col: string, s = 2) => { for (let k = 0; k < 5; k++) oval(c, x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * 0.75, s * 0.75, col); oval(c, x, y, s * 0.55, s * 0.55, "#ffd84d"); };
export const BLOOMS = ["#ff7fb0", "#b07cf0", "#fff", "#ff6b6b", "#ffb03a"];

/** drum-shaped stone basin */
export const drum = (c: Ctx, x: number, y: number, a: number, h: number, side: string, top: string) => {
  c.fillStyle = side; c.beginPath(); c.ellipse(x, y, a, a / 2, 0, 0, Math.PI); c.lineTo(x - a, y - h); c.ellipse(x, y - h, a, a / 2, 0, Math.PI, 0, true); c.closePath(); c.fill();
  c.strokeStyle = "#8f7c74"; c.lineWidth = 0.9; for (let i = -3; i <= 3; i++) { const q = (i / 3.6) * a, e = Math.sqrt(1 - (q / a) ** 2) * a / 2; c.beginPath(); c.moveTo(x + q, y + e); c.lineTo(x + q, y - h + e); c.stroke(); }
  oval(c, x, y - h, a, a / 2, top);
};

export const PROPS = new Set(["fountain", "planter", "table", "signpost", "well", "arch", "debris", "crop", "mud", "kennel", "wreck"]);
/** One tile of Posy's field. age: seconds since it came back; each flower springs up in turn, in a wave. */
export function drawCrop(c: Ctx, d: Deco, t: number, age = 99) {
  const at = iso(d.c + 0.5, d.r + 0.5);
  inked(c, `crop:${d.c},${d.r}`, "1", [at.x - 50, at.y - 80, at.x + 50, at.y + 30], g => paint(g, d, at.x, at.y));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const u = iso(d.c + 0.16 + i * 0.23, d.r + 0.2 + j * 0.3), a = age - 0.15 - ((d.c - 7) * 4 + i + (d.r - 17) * 3 + j) * 0.075; if (a <= 0) continue;
    const k = a > 2 ? 1 : 1 - Math.exp(-4 * a) * Math.cos(11 * a), col = (d.r * 3 + j) % 5;
    c.save(); c.translate(u.x, u.y); c.rotate(Math.sin(t * 1.6 + u.x * 0.06) * 0.06); c.scale(1.6 - k * 0.6, k);
    inked(c, "flower:" + col, "1", [-9, -23, 9, 4], g => { bar(g, 0, 0, 0, -11, 1.6, "#3f9a34"); oval(g, -2.6, -4, 3.4, 1.9, "#6cc04a"); oval(g, 2.6, -5, 3.4, 1.9, "#4fa53a"); bloom(g, 0, -14, BLOOMS[col], 3.1); }, 1.1);
    c.restore();
  }
}
export function drawProp(c: Ctx, d: Deco, t: number) {
  if (d.kind === "crop") return drawCrop(c, d, t);
  const p = iso(d.c + 0.5, d.r + 0.5), id = `${d.kind}:${d.c},${d.r}`, { x, y } = p;
  const box: [number, number, number, number] = [x - 50, y - 80, x + 50, y + 30];
  if (!["debris", "arch", "crop", "mud"].includes(d.kind)) oval(c, x + 4, y + 3, d.kind === "fountain" ? 34 : 18, d.kind === "fountain" ? 17 : 8, "rgba(40,30,60,.2)");
  inked(c, id, "1", box, g => paint(g, d, x, y), d.kind === "mud" ? 1 : 1.5);
  if (d.kind === "fountain") { // falling water
    c.lineCap = "round";
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, k = 0.5 + 0.5 * Math.sin(t * 6 + i); c.strokeStyle = i & 1 ? "#dff6ff" : "#8fdcff"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y - 48 - k * 2); c.quadraticCurveTo(x + Math.cos(a) * 13, y - 50, x + Math.cos(a) * 17, y - 12 + Math.sin(a) * 8); c.stroke(); }
  }
}

function paint(c: Ctx, d: Deco, x: number, y: number) {
  const r = rng(d.seed);
  switch (d.kind) {
    case "fountain":
      drum(c, x, y + 1, 31, 10, "#c9b5a3", "#eaddcb"); oval(c, x, y - 9, 26, 12.5, "#37b3f2"); oval(c, x - 5, y - 11, 14, 5, "#7fd6fb");
      drum(c, x, y - 8, 6, 22, "#b7a294", "#eaddcb"); drum(c, x, y - 28, 13, 4, "#c9b5a3", "#eaddcb"); oval(c, x, y - 32, 10, 4.5, "#59c4f7"); drum(c, x, y - 32, 3, 11, "#b7a294", "#eaddcb");
      for (let i = 0; i < 9; i++) { const a = 0.15 + (i / 8) * 2.84; oval(c, x + Math.cos(a) * 33, y + 2 + Math.sin(a) * 16, 4, 3, "#4fa53a"); bloom(c, x + Math.cos(a) * 33, y + Math.sin(a) * 16, BLOOMS[i % 3], 1.8); }
      break;
    case "planter": {
      const T = iso(d.c + 0.12, d.r + 0.2), R = iso(d.c + 0.88, d.r + 0.2), B = iso(d.c + 0.88, d.r + 0.8), L = iso(d.c + 0.12, d.r + 0.8);
      poly(c, [L, B, up(B, 7), up(L, 7)], "#d6c6b8"); poly(c, [B, R, up(R, 7), up(B, 7)], "#b6a397"); poly(c, [up(T, 7), up(R, 7), up(B, 7), up(L, 7)], "#7a4a2a", "#eee3d6", 2.5);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = iso(d.c + 0.24 + i * 0.17, d.r + 0.32 + j * 0.18); oval(c, q.x, q.y - 9, 4.2, 3.4, "#4fa53a"); bloom(c, q.x, q.y - 13, BLOOMS[(i + j * 2 + d.seed) % 5], 2.3); }
      break; }
    case "table":
      for (const s of [-1, 1]) { drum(c, x + s * 19, y + s * 4, 5, 8, "#a8652f", "#d98f4b"); }
      bar(c, x, y, x, y - 46, 2.6, "#8a5327"); drum(c, x, y - 12, 12, 2.5, "#a8652f", "#eaaa63"); oval(c, x - 4, y - 16, 2.6, 2, "#fff");
      for (let i = 0; i < 6; i++) { c.fillStyle = i & 1 ? "#fff6ea" : "#ee4b52"; c.beginPath(); c.moveTo(x, y - 54); c.lineTo(x - 24 + i * 8, y - 36 + Math.sin((i / 6) * Math.PI) * 5); c.quadraticCurveTo(x - 20 + i * 8, y - 31 + Math.sin(((i + 0.5) / 6) * Math.PI) * 5, x - 16 + i * 8, y - 36 + Math.sin(((i + 1) / 6) * Math.PI) * 5); c.fill(); }
      break;
    case "signpost":
      bar(c, x, y, x, y - 42, 4, "#8a5327");
      for (const [s, h, col] of [[1, 36, "#f0bd72"], [-1, 25, "#e3a75a"], [1, 14, "#f0bd72"]] as const) { poly(c, [{ x: x - s * 8, y: y - h - 4 }, { x: x + s * 15, y: y - h - 4 }, { x: x + s * 21, y: y - h }, { x: x + s * 15, y: y - h + 4 }, { x: x - s * 8, y: y - h + 4 }], col, "#8a5327", 1); bar(c, x - 4, y - h, x + s * 11, y - h, 1.3, "#8a5327"); }
      break;
    case "well":
      drum(c, x, y, 16, 12, "#c3b2a8", "#eaddcb"); oval(c, x, y - 12, 12, 5.5, "#2c86c4");
      bar(c, x - 13, y - 12, x - 13, y - 36, 3, "#8a5327"); bar(c, x + 13, y - 12, x + 13, y - 36, 3, "#8a5327"); bar(c, x - 13, y - 28, x + 13, y - 28, 2.4, "#a8652f"); bar(c, x, y - 28, x, y - 20, 1, "#f1e0bf"); drum(c, x, y - 14, 3.6, 6, "#a8652f", "#6b3d1b");
      poly(c, [{ x: x - 21, y: y - 33 }, { x: x + 21, y: y - 33 }, { x: x + 12, y: y - 50 }, { x: x - 12, y: y - 50 }], "#e2533f"); for (let k = 1; k < 3; k++) bar(c, x - 21 + k * 3, y - 33 - k * 6, x + 21 - k * 3, y - 33 - k * 6, 1, "#a83326");
      break;
    case "arch": { // spans the street, so people walk through it
      const a = iso(d.c - 0.08, d.r + 0.5), b = iso(d.c + 1.08, d.r + 0.5), m = lerpP(a, b, 0.5);
      for (const q of [a, b]) bar(c, q.x, q.y, q.x, q.y - 42, 3.4, "#f4ead8");
      for (let i = 0; i <= 18; i++) { const k = i / 18, e = k < 0.28 ? { x: a.x, y: a.y - (k / 0.28) * 42 } : k > 0.72 ? { x: b.x, y: b.y - ((1 - k) / 0.28) * 42 } : (() => { const u = (k - 0.28) / 0.44, q = lerpP(a, b, u); return { x: q.x, y: q.y - 42 - Math.sin(u * Math.PI) * 18 }; })(); oval(c, e.x, e.y, 5.4, 4.8, i & 1 ? "#4fa53a" : "#6cc04a"); bloom(c, e.x + (r() - 0.5) * 5, e.y + (r() - 0.5) * 4, BLOOMS[i % 3], 2.3); }
      void m; break; }
    case "crop": case "mud": {
      const q = (a: number, b: number) => iso(d.c + a, d.r + b);
      poly(c, [q(0.02, 0.02), q(0.98, 0.02), q(0.98, 0.98), q(0.02, 0.98)], d.kind === "crop" ? "#8a5330" : "#9a7a58");
      if (d.kind === "mud") { const m = q(0.3 + r() * 0.4, 0.3 + r() * 0.4); oval(c, m.x, m.y, 14, 5.5, "#7fb4cf"); oval(c, m.x - 3, m.y - 1, 7, 2, "#b5dcee"); for (let i = 0; i < 4; i++) { const u = q(0.12 + r() * 0.76, 0.12 + r() * 0.76); bar(c, u.x, u.y, u.x + 5, u.y - 2, 1.8, "#6f8a3a"); oval(c, u.x + 6, u.y - 2, 2, 1.6, "#b98a9a"); } break; }
      for (let j = 0; j < 3; j++) { const a = q(0.08, 0.2 + j * 0.3), b = q(0.92, 0.2 + j * 0.3); bar(c, a.x, a.y, b.x, b.y, 4, "#a5683f"); }
      break; }
    case "kennel": {
      const a = 0.08, e = 0.92, H = 20, T = 18, q = (u: number, v: number, z = 0) => up(iso(d.c + u, d.r + v), z);
      poly(c, [q(a, e), q(e, e), q(e, e, H), q(0.5, e, H + T - 4), q(a, e, H)], "#f0bd72"); poly(c, [q(e, e), q(e, a), q(e, a, H), q(e, e, H)], "#cf914a");
      for (const z of [7, 14]) { const u = q(a, e, z), v = q(e, e, z), w = q(e, a, z); bar(c, u.x, u.y, v.x, v.y, 0.9, "#a8652f"); bar(c, v.x, v.y, w.x, w.y, 0.9, "#8a5327"); }
      poly(c, [q(0.28, e), q(0.72, e), q(0.72, e, 11), q(0.62, e, 16), q(0.5, e, 18), q(0.38, e, 16), q(0.28, e, 11)], "#4a2813");
      poly(c, [q(0.5, e + 0.1, H + T), q(0.5, a - 0.08, H + T), q(e + 0.12, a - 0.08, H - 4), q(e + 0.12, e + 0.1, H - 4)], "#e2533f", "#a83326", 1); poly(c, [q(0.5, e + 0.1, H + T), q(a - 0.12, e + 0.1, H - 4), q(a - 0.12, e + 0.1, H - 8), q(0.5, e + 0.1, H + T - 5), q(e + 0.12, e + 0.1, H - 8), q(e + 0.12, e + 0.1, H - 4)], "#fff0d8");
      const b = q(0.1, 1.25); drum(c, b.x, b.y, 7, 4, "#2f86dd", "#8a5327"); break; }
    case "wreck": {
      const q = (u: number, v: number, z = 0) => up(iso(d.c + u, d.r + v), z);
      poly(c, [q(0.1, 0.9), q(0.55, 0.9), q(0.45, 0.9, 8), q(0.3, 0.9, 20), q(0.1, 0.9, 15)], "#e0a760"); poly(c, [q(0.3, 0.2), q(1.1, 0.4), q(1, 0.8, 4), q(0.25, 0.6, 12)], "#c94b3a", "#8f2f22", 1);
      for (const [a, b, e, f] of [[0.6, 1, 1.2, 0.8], [0.9, 0.5, 1.1, 1.1], [-0.1, 1, 0.5, 1.2]]) { const u = q(a, b), v = q(e, f); bar(c, u.x, u.y, v.x, v.y, 4.4, "#cf8d4c"); }
      break; }
    case "debris":
      for (let i = 0; i < 4; i++) { const a = r() * 3.1, q = 9 + r() * 7, u = x + (r() - 0.5) * 16, v = y - 3 + (r() - 0.5) * 8; bar(c, u - Math.cos(a) * q, v - Math.sin(a) * q * 0.45, u + Math.cos(a) * q, v + Math.sin(a) * q * 0.45, 4.4, i & 1 ? "#b8743a" : "#d1904f"); bar(c, u - Math.cos(a) * q * 0.7, v - Math.sin(a) * q * 0.3, u + Math.cos(a) * q * 0.5, v + Math.sin(a) * q * 0.22, 0.9, "#7c4a22"); }
      for (let i = 0; i < 3; i++) oval(c, x + (r() - 0.5) * 34, y + 2 + (r() - 0.5) * 10, 3.5 + r() * 2, 2.6, "#a796a6");
      oval(c, x + 8, y - 5, 5, 3.4, "#5aa83c"); oval(c, x + 12, y - 4, 4, 2.8, "#7cc850");
      break;
  }
}

/* ---- the stone bridge on the main street: river tiles c 3..4, row 12 ---- */
const C0 = 2.9, C1 = 5.1, R0 = 12.02, R1 = 12.98;
export const bridgeLift = (cc: number, rr: number) => (Math.floor(rr) === 12 && cc > C0 && cc < C1 ? Math.sin(((cc - C0) / (C1 - C0)) * Math.PI) * 13 : 0);
const span = (a: number, b: number, r: number, z = 0): P[] => Array.from({ length: 13 }, (_, i) => { const k = a + ((b - a) * i) / 12; return up(iso(k, r), bridgeLift(k, 12.5) + z); });
const BBOX: [number, number, number, number] = [iso(C0, R1).x - 12, iso(C0, R0).y - 34, iso(C1, R0).x + 12, iso(C1, R1).y + 22];

export function drawBridge(c: Ctx, mended: boolean, part: "deck" | "rail") {
  if (!mended && part === "rail") return;
  inked(c, "bridge:" + part, String(mended), BBOX, g => {
    const pieces: [number, number][] = mended ? [[C0, C1]] : [[C0, 3.42], [4.6, C1]];
    const parapet = (a: number, b: number, r: number) => { const lo = span(a, b, r), hi = span(a, b, r, 8); poly(g, [...lo, ...hi.reverse()], "#d9cbc3"); poly(g, [...span(a, b, r, 8), ...span(a, b, r, 11).reverse()], "#f6ece2", "#8f7c74", 0.8); for (let i = 1; i < 12; i += 2) { const k = a + ((b - a) * i) / 12, q = up(iso(k, r), bridgeLift(k, 12.5)); bar(g, q.x, q.y, q.x, q.y - 7, 0.9, "#8f7c74"); } };
    const face = (a: number, b: number) => { poly(g, [...span(a, b, R1), ...Array.from({ length: 13 }, (_, i) => up(iso(b + ((a - b) * i) / 12, R1), -11))], "#c3b1aa"); for (let i = 1; i < 12; i++) { const k = a + ((b - a) * i) / 12, q = iso(k, R1), z = bridgeLift(k, 12.5); bar(g, q.x, q.y - z + 2, q.x, q.y - z + 8, 0.9, "#8f7c74"); } };
    if (part === "deck") {
      for (const [a, b] of pieces) {
        if (!mended) face(a, b);
        poly(g, [...span(a, b, R0), ...span(a, b, R1).reverse()], "#eab08c");
        for (let i = 0; i <= 12; i++) { const k = a + ((b - a) * i) / 12, z = bridgeLift(k, 12.5), u = up(iso(k, R0), z), v = up(iso(k, R1), z); bar(g, u.x, u.y, v.x, v.y, 0.9, "#b9775a"); }
        parapet(a, b, R0); if (!mended) parapet(a, b, R1);
      }
      if (!mended) for (const [cc, rr, a] of [[3.8, 12.3, 0.5], [4.1, 12.75, -0.5], [3.95, 12.5, 1.2]]) { const q = iso(cc, rr); bar(g, q.x - Math.cos(a) * 15, q.y - Math.sin(a) * 10, q.x + Math.cos(a) * 15, q.y + Math.sin(a) * 10, 4.6, "#cf8d4c"); bar(g, q.x - Math.cos(a) * 11, q.y - Math.sin(a) * 7, q.x + Math.cos(a) * 9, q.y + Math.sin(a) * 6, 0.9, "#7c4a22"); }
    } else {
      face(C0, C1);
      const hole = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return up(iso(3.4 + u * 1.2, R1), Math.sin(u * Math.PI) * 13 - 9); });
      poly(g, hole, "#175f99", INK, 1.6);
      parapet(C0, C1, R1);
    }
  });
}
