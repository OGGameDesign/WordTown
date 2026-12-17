// The little picture beside the wheel: what your words are doing. Drawn at 550×270; k is progress, 0 to 1.
import { drawWalker, villager } from "../../people/villagers";
import { inked } from "../../town/ink";
import { bar, drum, oval, drawProp } from "../../town/props";
import { poly } from "../../town/iso";
import { rng } from "../../core/rng";
import type { Garden } from "./garden";
type Ctx = CanvasRenderingContext2D;
export const SW = 550, SH = 270;
const BOX: [number, number, number, number] = [0, 0, SW, SH];

const who = (c: Ctx, id: string, x: number, y: number, s: number, dir: number, t: number, step: number | null = null) => { c.save(); c.translate(x, y); c.scale(s, s); drawWalker(c, villager(id), 0, 0, dir, step, t); c.restore(); };
function land(c: Ctx, ground = "#86cf42", dusk = false) {
  const g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, dusk ? "#3f5f9e" : "#4db6f5"); g.addColorStop(1, dusk ? "#f3b58a" : "#d4f2ff"); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  if (!dusk) for (const [x, y] of [[90, 46], [330, 34], [470, 66]]) for (const [a, b, r] of [[-18, 4, 13], [0, 0, 18], [18, 4, 13]]) oval(c, x + a, y + b, r * 1.3, r * 0.75, "#fff");
  for (const [x, w, h, f] of [[60, 170, 70, "#6fb7a0"], [270, 210, 88, "#62ab93"], [480, 180, 72, "#6fb7a0"]] as const) oval(c, x, 176, w, dusk ? h * 0.8 : h, dusk ? "#4f6f86" : f);
  c.fillStyle = ground; c.fillRect(0, 168, SW, SH - 168);
}
function road(c: Ctx) {
  c.fillStyle = "#b9775a"; c.fillRect(0, 214, SW, 40); const r = rng(4);
  for (let j = 0; j < 3; j++) for (let x = -20 + (j & 1) * 14; x < SW; x += 28) { c.fillStyle = ["#eeb793", "#e2a27f", "#f5c8a6", "#d99377"][(r() * 4) | 0]; c.beginPath(); c.roundRect(x, 216 + j * 12.5, 26, 11, 3); c.fill(); }
}
function kiosk(c: Ctx, x: number, y: number) { // Rosie's counter, seen from the front
  inked(c, "s:kiosk", "1", [x - 90, y - 150, x + 90, y + 10], g => {
    g.fillStyle = "#ffe9bd"; g.fillRect(x - 70, y - 100, 140, 100); g.fillStyle = "#5c2f10"; g.fillRect(x - 56, y - 84, 112, 48);
    for (let i = 0; i < 9; i++) { g.fillStyle = "#b5713a"; g.fillRect(x - 74 + i * 16.5, y - 36, 15.5, 36); } g.fillStyle = "#e0a05c"; g.fillRect(x - 80, y - 42, 160, 9);
    poly(g, [{ x: x - 66, y: y - 140 }, { x: x + 66, y: y - 140 }, { x: x + 84, y: y - 112 }, { x: x - 84, y: y - 112 }], "#d9552f");
    for (let i = 0; i < 10; i++) { const a = x - 82 + i * 16.4; g.fillStyle = i & 1 ? "#fff6ea" : "#ee4b52"; g.beginPath(); g.moveTo(a, y - 112); g.lineTo(a + 16.4, y - 112); g.lineTo(a + 16.4, y - 92); g.arc(a + 8.2, y - 92, 8.2, 0, Math.PI); g.fill(); }
  }, 2.5);
}
function cup(c: Ctx, x: number, y: number, full: boolean) {
  bar(c, x + 17, y - 22, x + 25, y - 18, 4, "#e6d6c2"); bar(c, x + 25, y - 18, x + 18, y - 9, 4, "#e6d6c2");
  c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(x - 20, y - 30); c.lineTo(x + 20, y - 30); c.quadraticCurveTo(x + 18, y, x, y); c.quadraticCurveTo(x - 18, y, x - 20, y - 30); c.fill();
  oval(c, x, y - 30, 20, 6.5, full ? "#b5703a" : "#d9cbb8");
  if (full) { c.fillStyle = "#fff3dc"; c.beginPath(); c.moveTo(x, y - 25.5); c.bezierCurveTo(x - 15, y - 31, x - 7, y - 36, x, y - 31.5); c.bezierCurveTo(x + 7, y - 36, x + 15, y - 31, x, y - 25.5); c.fill(); }
}
const steam = (c: Ctx, x: number, y: number, t: number) => { for (let i = 0; i < 2; i++) { const k = (t * 0.5 + i / 2 + x * 0.01) % 1; c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - k)})`; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 5 + i * 10, y - k * 18); c.quadraticCurveTo(x + i * 10, y - 6 - k * 18, x - 5 + i * 10, y - 12 - k * 18); c.stroke(); } };

function pastry(c: Ctx, kind: number) { // standing on 0,0
  inked(c, "s:pastry" + kind, "1", [-24, -42, 24, 6], g => {
    if (kind === 0) { for (const [x, y, r] of [[-13, -7, 7], [13, -7, 7], [-7, -12, 9], [7, -12, 9], [0, -14, 10]]) { oval(g, x, y, r, r * 0.9, "#e0953c"); oval(g, x - 1, y - 3, r * 0.6, r * 0.3, "#f6bf6c"); } }
    else if (kind === 1) { g.fillStyle = "#c97c30"; g.beginPath(); g.roundRect(-17, -22, 34, 22, 9); g.fill(); for (const x of [-9, 0, 9]) bar(g, x - 2, -17, x + 2, -11, 3, "#f3c98a"); }
    else if (kind === 2) { poly(g, [{ x: -12, y: -14 }, { x: 12, y: -14 }, { x: 8, y: 0 }, { x: -8, y: 0 }], "#5aa8e6"); oval(g, 0, -17, 14, 8, "#ff9ec0"); oval(g, 0, -24, 9, 6, "#ffb9d2"); oval(g, 0, -31, 3.5, 3.5, "#e2374a"); }
    else if (kind === 3) { oval(g, 0, -15, 15, 15, "#d98f4b"); oval(g, 0, -16, 13, 12, "#b07cf0"); oval(g, 0, -15, 5, 5, "#6f3d18"); for (const [x, y] of [[-8, -20], [6, -24], [9, -13], [-6, -9]]) oval(g, x, y, 1.6, 1.6, "#ffe07a"); }
    else if (kind === 4) { poly(g, [{ x: -18, y: -12 }, { x: 18, y: -12 }, { x: 13, y: 0 }, { x: -13, y: 0 }], "#c9d6e2"); oval(g, 0, -13, 18, 8, "#e8a24c"); for (const x of [-8, 0, 8]) bar(g, x - 3, -17, x + 3, -10, 2, "#b5652a"); }
    else { oval(g, 0, -13, 14, 13, "#d9974f"); for (const [x, y] of [[-6, -18], [5, -19], [0, -11], [8, -9], [-8, -8]]) oval(g, x, y, 2.4, 2.2, "#5c2f10"); }
  }, 1.8);
}

/** k: where the picture has got to (it eases toward the real progress); since: seconds since the last word */
export function drawScene(c: Ctx, id: string, k: number, t: number, n: number, moving: boolean, since = 9, { garden, plant, cake }: { garden?: Garden; plant?: HTMLImageElement | null; cake?: boolean } = {}) {
  c.clearRect(0, 0, SW, SH);
  if (id === "beans" || id === "milk") {
    land(c); road(c); kiosk(c, 462, 216); who(c, "rosie", 462, 176, 1.15, -1, t);
    const x = 70 + k * 250, step = moving ? t * 10 : null;
    c.save(); c.translate(x, 238);
    inked(c, "s:cart-" + id, "1", [-66, -80, 66, 22], g => {
      if (id === "beans") for (const [a, b] of [[-30, -34], [4, -34], [-13, -54]]) { oval(g, a, b, 18, 16, "#d9ad72"); oval(g, a - 4, b - 4, 9, 7, "#eccb98"); bar(g, a - 6, b - 14, a + 6, b - 14, 4, "#a8763c"); oval(g, a + 2, b + 2, 4.5, 6, "#6b3a1c"); bar(g, a + 2, b - 2, a + 2, b + 6, 1, "#d9ad72"); }
      else for (const a of [-34, -8, 18]) { drum(g, a, -18, 11, 28, "#c9d6e2", "#eef5fb"); drum(g, a, -46, 7, 7, "#a9bccb", "#dfeaf3"); }
      g.fillStyle = "#b5713a"; g.fillRect(-50, -24, 88, 20); g.fillStyle = "#d8944f"; g.fillRect(-53, -27, 94, 6); bar(g, 38, -14, 60, -18, 5, "#8a5327");
    }, 2.5);
    for (const a of [-30, 20]) { c.save(); c.translate(a, 0); c.rotate(k * 22); inked(c, "s:wheel", "1", [-18, -18, 18, 18], g => { oval(g, 0, 0, 14, 14, "#8a5327"); oval(g, 0, 0, 9.5, 9.5, "#e6b377"); bar(g, -10, 0, 10, 0, 3, "#8a5327"); bar(g, 0, -10, 0, 10, 3, "#8a5327"); }, 2); c.restore(); }
    c.restore(); who(c, "pip", x + 78, 244, 1.45, 1, t, step);
  } else if (id === "lattes") {
    c.fillStyle = "#7a421b"; c.fillRect(0, 0, SW, SH); c.fillStyle = "#8f5426"; for (let x = 0; x < SW; x += 46) c.fillRect(x, 0, 42, SH);
    inked(c, "s:shelf", "1", BOX, g => { for (const y of [52, 96]) { g.fillStyle = "#d8944f"; g.fillRect(30, y, 150, 8); g.fillRect(370, y, 150, 8); for (let i = 0; i < 5; i++) for (const b of [44, 384]) { g.fillStyle = ["#ee4b52", "#fff1d8", "#4fa53a", "#2f86dd", "#ffc94a"][(i + y) % 5]; g.beginPath(); g.roundRect(b + i * 26, y - 24, 17, 24, 4); g.fill(); } } }, 2);
    who(c, "rosie", 275, 196, 2.6, 1, t);
    inked(c, "s:bar", "1", BOX, g => { g.fillStyle = "#b5713a"; g.fillRect(-10, 190, SW + 20, 100); g.fillStyle = "#e8b06a"; g.fillRect(-10, 178, SW + 20, 34); }, 2.5);
    inked(c, "s:cups", String(n), BOX, g => { for (let i = 0; i < 8; i++) cup(g, 42 + i * 66, 240, i < n); }, 2);
    for (let i = 0; i < n; i++) steam(c, 42 + i * 66, 200, t + i * 0.3);
  } else if (id === "bakery") {
    c.fillStyle = "#f6cf8e"; c.fillRect(0, 0, SW, SH); c.fillStyle = "#f1c27a"; for (let x = 0; x < SW; x += 52) c.fillRect(x, 0, 26, SH);
    inked(c, "s:bake", "1", BOX, g => { g.fillStyle = "#a8652f"; g.beginPath(); g.roundRect(20, 16, 372, 186, 12); g.fill(); g.fillStyle = "#6f3d18"; g.beginPath(); g.roundRect(30, 26, 352, 168, 8); g.fill(); for (const y of [72, 127, 182]) { g.fillStyle = "#e0a05c"; g.fillRect(26, y, 360, 10); } }, 2.4);
    const pop = 1 + Math.exp(-4 * since) * Math.sin(13 * since) * 0.7;
    for (let i = 0; i < Math.min(n, 24); i++) { const s = i === n - 1 ? pop : 1; c.save(); c.translate(54 + (i % 8) * 43.5, 72 + ((i / 8) | 0) * 55); c.scale(2 - s, s); pastry(c, (i * 5 + ((i / 8) | 0)) % 6); c.restore(); }
    who(c, "honey", 468, 226, 2.9, -1, t);
    inked(c, "s:bakebar", "1", BOX, g => { g.fillStyle = "#b5713a"; g.fillRect(-10, 222, SW + 20, 60); g.fillStyle = "#f0bd72"; g.fillRect(-10, 212, SW + 20, 18); }, 2.4);
    if (cake) { c.save(); c.translate(330, 216); c.scale(2 - pop, pop); inked(c, "s:cake", "1", [-50, -84, 50, 8], g => { drum(g, 0, -4, 38, 5, "#c9d6e2", "#fff"); drum(g, 0, -9, 30, 26, "#fff3dc", "#ff9ec0"); for (let i = 0; i < 7; i++) oval(g, -27 + i * 9, -34 + Math.sin((i / 6) * Math.PI) * 13, 5.5, 8, "#ff9ec0"); for (const [x, y] of [[-14, -40], [12, -41], [0, -33]]) oval(g, x, y, 5, 5, "#e2374a"); bar(g, 0, -42, 0, -60, 4, "#7fd0ff"); oval(g, 0, -66, 4, 6, "#ffd84d"); }, 2); c.restore(); }
    else steam(c, 330, 208, t);
  } else if (plant !== undefined) {
    land(c); road(c); const q = Math.exp(-3.6 * since) * Math.sin(13 * since) * (k >= 1 ? 0.2 : 0.09);
    oval(c, 230, 252, 66, 10, "rgba(60,30,20,.25)");
    if (plant) { c.save(); c.translate(230, 262); c.scale(1 - q * 0.7, 1 + q); c.drawImage(plant, -108, -259, 216, 259); c.restore(); }
    who(c, "posy", 420, 246, 2.3, -1, t);
  } else if (garden) {
    land(c); garden.draw(c, t);
  } else if (id === "barked") {
    land(c, "#6aa845", true);
    inked(c, "s:woods", "1", BOX, g => { const r = rng(8); for (let i = 0; i < 11; i++) { const x = 20 + i * 52 + r() * 16, y = 176 + r() * 8; bar(g, x, y, x, y - 30, 8, "#6b3d1b"); for (let m = 0; m < 3; m++) poly(g, [{ x: x - 32 + m * 8, y: y - 20 - m * 26 }, { x: x + 32 - m * 8, y: y - 20 - m * 26 }, { x, y: y - 62 - m * 26 }], ["#23703f", "#2c8049", "#379054"][m]); } }, 2.2);
    const N = 14, done = Math.round(k * N);
    for (let i = 0; i < N; i++) { const x = 110 + i * 22, y = 232 + Math.sin(i * 0.8) * 14 + (i & 1 ? 7 : -7), f = i < done ? "#4a2813" : "rgba(40,60,20,.18)"; oval(c, x, y, 6, 5, f); for (const [a, b] of [[4, -6], [8, -2], [8, 4]]) oval(c, x + a, y + b, 2.4, 2.2, f); }
    who(c, "builder", 52, 250, 1.7, 1, t);
    if (k >= 1) who(c, "biscuit", 470, 238, 1.7, -1, t);
    inked(c, "s:bush", "1", BOX, g => { for (const [x, y, r, f] of [[440, 238, 24, "#3f9a34"], [500, 238, 26, "#3f9a34"], [470, 226, 26, "#4fa53a"]] as const) oval(g, x, y + (k >= 1 ? 14 : 0), r, r * 0.85, f); }, 2.2);
    if (k > 0.5 && k < 1 && (t * 0.6) % 3 > 0.2) for (const x of [462, 480]) { oval(c, x, 222, 6, 7, "#fff"); oval(c, x - 1.5, 223, 3, 4, "#3a1f14"); }
  } else if (id === "house") {
    land(c);
    c.setLineDash([7, 6]); for (const p of [[[190, 236], [190, 132], [360, 132], [360, 236]], [[166, 140], [275, 58], [384, 140]]]) poly(c, p.map(([x, y]) => ({ x, y })), "rgba(60,130,230,.14)", "#2f6fd0", 2.5); c.setLineDash([]);
    // each piece lands with a bounce, the last one with a big one
    const q = Math.exp(-3.4 * since) * Math.sin(14 * since) * (k >= 1 || n >= 8 ? 0.4 : 0.12);
    c.save(); c.translate(275, 246); c.scale(1 - q * 0.6, 1 + q); c.translate(-275, -246);
    inked(c, "s:house", String(n), BOX, g => {
      const plank = (x: number, y: number, w: number, hh: number, f: string) => { g.fillStyle = f; g.fillRect(x, y, w, hh); g.fillStyle = "rgba(80,35,10,.28)"; for (let q = y + 13; q < y + hh; q += 13) g.fillRect(x, q, w, 1.8); };
      if (n >= 1) plank(180, 234, 190, 12, "#a8652f");
      if (n >= 2) plank(190, 136, 50, 99, "#e6a660"); if (n >= 3) plank(310, 136, 50, 99, "#e6a660");
      if (n >= 4) { poly(g, [{ x: 192, y: 138 }, { x: 358, y: 138 }, { x: 275, y: 74 }], "#f0bd72"); plank(238, 136, 74, 26, "#e6a660"); g.fillStyle = "#4a2813"; g.beginPath(); g.moveTo(240, 235); g.lineTo(240, 190); g.arc(275, 190, 35, Math.PI, 0); g.lineTo(310, 235); g.fill(); }
      if (n >= 5) poly(g, [{ x: 162, y: 146 }, { x: 275, y: 60 }, { x: 275, y: 82 }, { x: 178, y: 156 }], "#e2533f");
      if (n >= 6) poly(g, [{ x: 388, y: 146 }, { x: 275, y: 60 }, { x: 275, y: 82 }, { x: 372, y: 156 }], "#c43d2d");
      if (n >= 7) { g.fillStyle = "#fff6e6"; g.beginPath(); g.roundRect(236, 108, 78, 24, 6); g.fill(); g.fillStyle = "#7d4522"; g.font = "900 16px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BISCUIT", 275, 121); }
      if (n >= 8) { drum(g, 412, 246, 20, 10, "#2f86dd", "#8a5327"); oval(g, 407, 235, 6, 4, "#f0e4d0"); oval(g, 418, 234, 6, 4, "#f0e4d0"); }
    }, 2.5);
    c.restore();
    who(c, "builder", 82, 250, 1.75, 1, t);
    if (k >= 1) { who(c, "biscuit", 330, 254, 1.9, -1, t, moving ? t * 10 : null); c.fillStyle = "#ee4b72"; const y = 150 - ((t * 14) % 22); c.beginPath(); c.moveTo(330, y); c.bezierCurveTo(310, y - 16, 322, y - 28, 330, y - 17); c.bezierCurveTo(338, y - 28, 350, y - 16, 330, y); c.fill(); }
  } else { // the daily crossword
    land(c); road(c); c.save(); c.translate(140, 232); c.scale(1.7, 1.7); drawProp(c, { kind: "fountain", c: -0.5, r: -0.5, seed: 1 }, t); c.restore();
    who(c, "clerk", 400, 246, 2.4, -1, t);
    inked(c, "s:ticks", String(n), BOX, g => { g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(236, 60, 92, 112, 8); g.fill(); for (let i = 0; i < 8; i++) { const x = 254 + (i & 1) * 40, y = 82 + (i >> 1) * 23; g.fillStyle = i < n ? "#4fb53a" : "#e3d6c2"; g.beginPath(); g.roundRect(x - 8, y - 8, 32, 16, 5); g.fill(); } }, 2.2);
  }
}
