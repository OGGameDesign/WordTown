// Drawing the town: terrain tiles, buildings, and scenery. Everything is drawn in code, in world pixels
// (the camera transform is already set). Each building is one call, so a sprite could replace it later.
import { iso, lerpP, mix, poly, shade, TH, TW, up, type P } from "./iso";
import type { Deco, PlaceDef, Terrain } from "./map";
import { N } from "./map";
import { rng } from "../core/rng";
import type { Season } from "../core/date";

export interface Look { season: Season; night: number; t: number } // night 0..1, t seconds

const at = (c: number, r: number, z = 0): P => up(iso(c, r), z);

/* ---------------- terrain ---------------- */
const GRASS: Record<Season, [string, string]> = {
  spring: ["#97d46e", "#8ccb64"], summer: ["#82c55a", "#78bb52"], autumn: ["#b9c564", "#aebb5a"], winter: ["#eef4f7", "#e4edf2"],
};

export function drawTile(c: CanvasRenderingContext2D, x: number, y: number, t: Terrain, L: Look) {
  const T = iso(x, y), R = iso(x + 1, y), B = iso(x + 1, y + 1), Lp = iso(x, y + 1);
  const pts = [T, R, B, Lp];
  const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const g = GRASS[L.season];
  if (t === "grass" || t === "sand" || t === "soil") {
    const col = t === "sand" ? "#ecd9a6" : t === "soil" ? "#8a5f3e" : g[(x + y) & 1];
    poly(c, pts, col, col, 1);
    if (t === "grass") { // a few tufts
      c.strokeStyle = L.season === "winter" ? "#c9d9e2" : shade(g[0], -0.18);
      c.lineWidth = 1.2; c.lineCap = "round";
      for (let i = 0; i < 2; i++) {
        const u = ((h >> (i * 5)) & 31) / 31, v = ((h >> (i * 5 + 10)) & 31) / 31;
        const p = lerpP(lerpP(T, B, 0.25 + u * 0.5), lerpP(Lp, R, 0.25 + v * 0.5), 0.5);
        c.beginPath(); c.moveTo(p.x - 2, p.y); c.lineTo(p.x - 3, p.y - 4); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - 5); c.moveTo(p.x + 2, p.y); c.lineTo(p.x + 3, p.y - 4); c.stroke();
      }
    } else if (t === "soil") {
      c.strokeStyle = "#6e4a2e"; c.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) { const a = lerpP(T, Lp, i / 4), b = lerpP(R, B, i / 4); c.beginPath(); c.moveTo(a.x + 3, a.y); c.lineTo(b.x - 3, b.y); c.stroke(); }
    }
  } else if (t === "path" || t === "plaza") {
    const base = t === "plaza" ? "#efdcb8" : "#e2c99c";
    poly(c, pts, base, base, 1);
    const r = rng(h);
    c.fillStyle = shade(base, -0.12);
    for (let i = 0; i < (t === "plaza" ? 3 : 4); i++) {
      const p = lerpP(lerpP(T, B, 0.15 + r() * 0.7), lerpP(Lp, R, 0.15 + r() * 0.7), 0.5);
      c.beginPath(); c.ellipse(p.x, p.y, 3 + r() * 3, 1.6 + r() * 1.2, 0, 0, Math.PI * 2); c.fill();
    }
    if (t === "plaza") { c.strokeStyle = shade(base, -0.06); c.lineWidth = 1; poly(c, pts, undefined, shade(base, -0.07), 1); }
  } else if (t === "water" || t === "bridge") {
    const wc = L.season === "winter" ? "#a9d3e8" : "#6cc1e3";
    poly(c, pts, wc, wc, 1);
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.4; c.lineCap = "round";
    const ph = L.t * 0.8 + (h % 100) / 16;
    const p = lerpP(T, B, 0.5), s = Math.sin(ph) * 4;
    c.beginPath(); c.moveTo(p.x - 8 + s, p.y - 2); c.quadraticCurveTo(p.x - 4 + s, p.y - 4, p.x + s, p.y - 2); c.stroke();
    if (t === "bridge") {
      const lift = 6;
      const q = pts.map(p => up(p, lift));
      poly(c, q, "#b9804f", "#7a4f2c", 1.2);
      c.strokeStyle = "#8f5f37"; c.lineWidth = 1;
      for (let i = 1; i < 5; i++) { const a = lerpP(q[0], q[3], i / 5), b = lerpP(q[1], q[2], i / 5); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      c.fillStyle = "#7a4f2c"; // rails
      for (const [a, b] of [[q[0], q[1]], [q[3], q[2]]]) { c.fillRect(a.x - 1.5, a.y - 10, 3, 10); c.fillRect(b.x - 1.5, b.y - 10, 3, 10); c.beginPath(); c.moveTo(a.x, a.y - 9); c.lineTo(b.x, b.y - 9); c.strokeStyle = "#7a4f2c"; c.lineWidth = 2.5; c.stroke(); }
    }
  }
}

/** the island's earthy sides along the two front edges */
export function drawCliffs(c: CanvasRenderingContext2D, terrain: Terrain[][], L: Look) {
  const D = 34;
  const side = (a: P, b: P, col: string, water: boolean) => {
    poly(c, [a, b, up(b, -D), up(a, -D)], col);
    if (!water) {
      poly(c, [a, b, up(b, -7), up(a, -7)], L.season === "winter" ? "#dfe9ee" : "#6aa84a");
      c.strokeStyle = "rgba(0,0,0,.08)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(a.x, a.y + 18); c.lineTo(b.x, b.y + 18); c.stroke();
    }
  };
  for (let x = 0; x < N; x++) { const t = terrain[x][N - 1]; side(iso(x, N), iso(x + 1, N), t === "water" ? "#4aa3c9" : "#a8714a", t === "water"); }
  for (let y = 0; y < N; y++) { const t = terrain[N - 1][y]; side(iso(N, y), iso(N, y + 1), t === "water" ? "#3b8fb4" : "#8c5a39", t === "water"); }
}

/* ---------------- buildings ---------------- */
type Face = { A: P; B: P; n: number; light: number };
/** draw in a wall's own coordinates: x along the wall (0..n px), y up from the ground */
function onFace(c: CanvasRenderingContext2D, f: Face, draw: () => void) {
  c.save();
  c.transform((f.B.x - f.A.x) / f.n, (f.B.y - f.A.y) / f.n, 0, -1, f.A.x, f.A.y);
  draw();
  c.restore();
}
const rrect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
};

function windowAt(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, trim: string, L: Look, box: boolean) {
  // y is the sill height; the window goes up from there (the face's y axis points up)
  c.fillStyle = trim; rrect(c, x - 2, y - 2, w + 4, h + 4, 3); c.fill();
  const glow = L.night > 0.3;
  c.fillStyle = glow ? mix("#9fd3f0", "#ffd36b", Math.min(1, L.night * 1.4)) : "#a9dcf2";
  rrect(c, x, y, w, h, 2); c.fill();
  if (!glow) { c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.moveTo(x + 2, y + h - 2); c.lineTo(x + w * 0.45, y + h - 2); c.lineTo(x + 2, y + h * 0.4); c.fill(); }
  c.strokeStyle = trim; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
  if (box) { // a window box of flowers
    c.fillStyle = "#8a5a3b"; c.fillRect(x - 3, y - 5, w + 6, 5);
    const cols = ["#ff8fab", "#ffd166", "#ffffff", "#c77dff"];
    for (let i = 0; i < 5; i++) { c.fillStyle = "#5aa847"; c.beginPath(); c.arc(x - 1 + i * (w + 2) / 4, y + 1, 2.4, 0, 7); c.fill(); c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(x - 1 + i * (w + 2) / 4, y + 2.5, 1.8, 0, 7); c.fill(); }
  }
}

function door(c: CanvasRenderingContext2D, x: number, w: number, h: number, col: string, trim: string) {
  c.fillStyle = trim; rrect(c, x - 2, -1, w + 4, h + 3, w / 2); c.fill();
  c.fillStyle = col; rrect(c, x, 0, w, h, w / 2 - 1); c.fill();
  c.strokeStyle = shade(col, -0.2); c.lineWidth = 1; c.beginPath(); c.moveTo(x + w / 2, 0); c.lineTo(x + w / 2, h - 3); c.stroke();
  c.fillStyle = "#ffd36b"; c.beginPath(); c.arc(x + w * 0.72, h * 0.45, 1.4, 0, 7); c.fill();
}

function awning(c: CanvasRenderingContext2D, x: number, y: number, w: number, cols: [string, string]) {
  const n = Math.max(3, Math.round(w / 7)), sw = w / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[i & 1];
    c.beginPath(); c.moveTo(x + i * sw, y); c.lineTo(x + (i + 1) * sw, y); c.lineTo(x + (i + 1) * sw, y - 9);
    c.arc(x + (i + 0.5) * sw, y - 9, sw / 2, 0, Math.PI, true); c.closePath(); c.fill();
  }
  c.fillStyle = shade(cols[1], -0.15); c.fillRect(x, y, w, 2);
}

function sign(c: CanvasRenderingContext2D, cx: number, y: number, text: string, trim: string, icon: string) {
  if (!text) return;
  c.font = "800 9px Nunito, system-ui, sans-serif";
  const tw = c.measureText(text).width + 18, h = 13;
  c.fillStyle = trim; rrect(c, cx - tw / 2 - 1.5, y - 1.5, tw + 3, h + 3, 4); c.fill();
  c.fillStyle = "#fff8ea"; rrect(c, cx - tw / 2, y, tw, h, 3); c.fill();
  c.save(); c.scale(1, -1); // text reads upright on the wall
  c.fillStyle = trim; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, cx + 5, -(y + h / 2) + 0.5);
  c.font = "8px system-ui"; c.fillText(icon, cx - tw / 2 + 7, -(y + h / 2) + 0.5);
  c.restore();
}

const ICON: Record<string, string> = { flower: "🌸", bread: "🥐", paper: "📰", tea: "🍵", bell: "🔔", leaf: "🌱", home: "" };

export function drawBuilding(c: CanvasRenderingContext2D, p: PlaceDef, level: number, L: Look, hover: boolean) {
  const s = p.style, { w, d, h } = p;
  const T = at(p.c, p.r), R = at(p.c + w, p.r), B = at(p.c + w, p.r + d), Lf = at(p.c, p.r + d);
  // soft shadow
  c.fillStyle = "rgba(40,30,60,.16)";
  poly(c, [lerpP(T, R, 0.2), { x: R.x + 18, y: R.y + 8 }, { x: B.x + 18, y: B.y + 8 }, B, Lf].map(q => ({ x: q.x + 6, y: q.y + 2 })), "rgba(40,30,60,.14)");
  const wallL = hover ? shade(s.wall, 0.25) : s.wall, wallR = shade(wallL, -0.13);
  // walls
  poly(c, [Lf, B, up(B, h), up(Lf, h)], wallL);
  poly(c, [B, R, up(R, h), up(B, h)], wallR);
  c.strokeStyle = shade(s.trim, 0.1); c.lineWidth = 2;
  c.beginPath(); c.moveTo(B.x, B.y); c.lineTo(B.x, B.y - h); c.stroke(); // the corner post
  poly(c, [Lf, B, up(B, 4), up(Lf, 4)], shade(s.trim, 0.25)); // baseboards
  poly(c, [B, R, up(R, 4), up(B, 4)], shade(s.trim, 0.1));

  const faces: Record<string, Face> = {
    left: { A: Lf, B, n: w * 32, light: 0 },
    right: { A: B, B: R, n: d * 32, light: -0.13 },
  };
  for (const [name, f] of Object.entries(faces)) {
    const hasDoor = p.door === name;
    onFace(c, f, () => {
      const n = f.n;
      const winW = 11, winH = 12, sill = h * 0.38;
      if (hasDoor) {
        const dw = 13, dh = Math.min(24, h * 0.6), dx = n / 2 - dw / 2;
        door(c, dx, dw, dh, shade(s.trim, 0.15), s.trim);
        const slots = n >= 64 ? [n * 0.18, n * 0.82] : [n * 0.18];
        for (const x of slots) windowAt(c, x - winW / 2, sill, winW, winH, s.trim, L, level >= 2);
        if (s.awning) awning(c, dx - 6, dh + 12, dw + 12, s.awning);
        sign(c, n / 2, h - 15, s.sign, s.trim, ICON[s.icon]);
      } else {
        const k = Math.max(1, Math.round(n / 34));
        for (let i = 0; i < k; i++) windowAt(c, (n * (i + 0.5)) / k - winW / 2, sill, winW, winH, s.trim, L, level >= 2);
      }
      if (level >= 4) { // a string of little lights under the eaves
        for (let i = 0; i <= 8; i++) {
          const x = (n * i) / 8, y = h - 3 - Math.sin((i / 8) * Math.PI) * 3;
          c.fillStyle = ["#ffd166", "#ff8fab", "#8fd3ff", "#c3f584"][i % 4];
          c.globalAlpha = 0.5 + 0.5 * Math.max(L.night, 0.4); c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); c.globalAlpha = 1;
        }
      }
    });
  }
  drawRoof(c, p, level, L, hover);
}

function drawRoof(c: CanvasRenderingContext2D, p: PlaceDef, level: number, L: Look, hover: boolean) {
  const s = p.style, { w, d, h } = p, o = 0.14;
  const c0 = p.c - o, c1 = p.c + w + o, r0 = p.r - o, r1 = p.r + d + o;
  const alongC = w >= d, hip = s.roofKind === "hip";
  const top = h + s.roofH;
  const base = hover ? shade(s.roof, 0.2) : s.roof;
  const snow = L.season === "winter";
  const lightCol = snow ? "#f7fbff" : base, darkCol = snow ? "#dfe8f0" : s.roofDark || shade(base, -0.22), midCol = snow ? "#eaf1f7" : shade(base, -0.1);
  const lines = (a: P, b: P, e: P, f: P, col: string) => { // shingle rows between eave a–b and ridge e–f
    c.strokeStyle = col; c.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const t = i / 4, u = lerpP(a, f, t), v = lerpP(b, e, t); c.beginPath(); c.moveTo(u.x, u.y); c.lineTo(v.x, v.y); c.stroke(); }
  };
  if (alongC) {
    const rm = (r0 + r1) / 2, ins = hip ? (r1 - r0) / 2 * 0.85 : 0;
    const e1 = at(c0 + ins, rm, top), e2 = at(c1 - ins, rm, top);
    const bT = at(c0, r0, h), bR = at(c1, r0, h), bB = at(c1, r1, h), bL = at(c0, r1, h);
    poly(c, [bT, bR, e2, e1], darkCol);
    poly(c, [bT, bL, e1], darkCol);
    if (!hip) poly(c, [at(p.c + w, p.r, h), at(p.c + w, p.r + d, h), at(p.c + w, rm, top - 2)], shade(p.style.wall, -0.13));
    poly(c, [bL, bB, e2, e1], lightCol, shade(base, -0.3), 1);
    lines(bL, bB, e2, e1, snow ? "#d5e0ea" : shade(base, -0.12));
    if (hip) poly(c, [bR, bB, e2], midCol, shade(base, -0.3), 1);
    else { c.strokeStyle = s.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(bR.x, bR.y); c.lineTo(e2.x, e2.y); c.lineTo(bB.x, bB.y); c.stroke(); }
  } else {
    const cm = (c0 + c1) / 2, ins = hip ? (c1 - c0) / 2 * 0.85 : 0;
    const e1 = at(cm, r0 + ins, top), e2 = at(cm, r1 - ins, top);
    const bT = at(c0, r0, h), bR = at(c1, r0, h), bB = at(c1, r1, h), bL = at(c0, r1, h);
    poly(c, [bT, bL, e2, e1], darkCol);
    poly(c, [bT, bR, e1], darkCol);
    if (!hip) poly(c, [at(p.c, p.r + d, h), at(p.c + w, p.r + d, h), at(cm, p.r + d, top - 2)], p.style.wall);
    poly(c, [bR, bB, e2, e1], midCol, shade(base, -0.3), 1);
    lines(bR, bB, e2, e1, snow ? "#d5e0ea" : shade(base, -0.2));
    if (hip) poly(c, [bL, bB, e2], lightCol, shade(base, -0.3), 1);
    else { c.strokeStyle = s.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(bL.x, bL.y); c.lineTo(e2.x, e2.y); c.lineTo(bB.x, bB.y); c.stroke(); }
  }
  if (level >= 3) { // a chimney, puffing at night or in winter
    const cc = p.c + w * 0.3, cr = p.r + d * 0.3, z = h + s.roofH * 0.55;
    const a = at(cc, cr, z), b = at(cc + 0.35, cr, z), e = at(cc + 0.35, cr + 0.35, z), f = at(cc, cr + 0.35, z), H = 16;
    poly(c, [f, e, up(e, H), up(f, H)], "#b5654a"); poly(c, [e, b, up(b, H), up(e, H)], "#8f4a36");
    poly(c, [up(a, H), up(b, H), up(e, H), up(f, H)], "#5a2e22");
    if (L.night > 0.3 || L.season === "winter") for (let i = 0; i < 3; i++) {
      const k = (L.t * 0.25 + i / 3) % 1; c.fillStyle = `rgba(240,240,245,${0.5 * (1 - k)})`;
      c.beginPath(); c.arc(a.x + 6 + k * 10, a.y - H - k * 26, 3 + k * 5, 0, 7); c.fill();
    }
  }
  if (level >= 5) { // a little flag on top
    const tp = alongC ? at((c0 + c1) / 2, (r0 + r1) / 2, top) : at((c0 + c1) / 2, (r0 + r1) / 2, top);
    c.strokeStyle = "#5a3a22"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tp.x, tp.y); c.lineTo(tp.x, tp.y - 22); c.stroke();
    c.fillStyle = s.awning ? s.awning[1] : "#e8577e"; const wv = Math.sin(L.t * 3) * 2;
    c.beginPath(); c.moveTo(tp.x, tp.y - 22); c.quadraticCurveTo(tp.x + 7, tp.y - 22 + wv, tp.x + 13, tp.y - 19); c.lineTo(tp.x, tp.y - 14); c.fill();
  }
}

/** A building that isn't open yet: a fenced lot with a sign. */
export function drawLot(c: CanvasRenderingContext2D, p: PlaceDef, label: string, L: Look, hover: boolean) {
  const T = at(p.c, p.r), R = at(p.c + p.w, p.r), B = at(p.c + p.w, p.r + p.d), Lf = at(p.c, p.r + p.d);
  poly(c, [T, R, B, Lf], hover ? "#d9b88f" : "#c9a47a");
  const st = (q: P) => { c.fillStyle = "#8a5a3b"; c.fillRect(q.x - 1.5, q.y - 12, 3, 12); };
  const ins = [lerpP(T, B, 0.06), lerpP(R, Lf, 0.06), lerpP(B, T, 0.06), lerpP(Lf, R, 0.06)];
  ins.forEach(st);
  c.strokeStyle = "#e6c35a"; c.lineWidth = 1.5; c.setLineDash([4, 3]);
  poly(c, ins.map(q => up(q, 9)), undefined, "#e6c35a", 1.5); c.setLineDash([]);
  const m = lerpP(Lf, R, 0.5);
  c.fillStyle = "#8a5a3b"; c.fillRect(m.x - 1.5, m.y - 30, 3, 30);
  c.font = "800 9px Nunito, system-ui, sans-serif"; const tw = c.measureText(label).width + 12;
  c.fillStyle = "#fff8ea"; c.strokeStyle = "#8a5a3b"; c.lineWidth = 2;
  rrect(c, m.x - tw / 2, m.y - 44, tw, 16, 4); c.fill(); c.stroke();
  c.fillStyle = "#6b4226"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, m.x, m.y - 36);
  void L;
}

/** The community garden plot: a low fence, its soil, and what has been planted. */
export function drawGardenPlot(c: CanvasRenderingContext2D, p: PlaceDef, hover: boolean) {
  const T = at(p.c, p.r), R = at(p.c + p.w, p.r), B = at(p.c + p.w, p.r + p.d), Lf = at(p.c, p.r + p.d);
  const post = (q: P) => { c.fillStyle = "#f6efe2"; c.fillRect(q.x - 1.5, q.y - 10, 3, 10); };
  const fence = (a: P, b: P) => {
    for (let i = 0; i <= 8; i++) post(lerpP(a, b, i / 8));
    c.strokeStyle = hover ? "#fff" : "#efe5d2"; c.lineWidth = 2;
    for (const z of [4, 8]) { c.beginPath(); c.moveTo(a.x, a.y - z); c.lineTo(b.x, b.y - z); c.stroke(); }
  };
  fence(T, R); fence(T, Lf); fence(Lf, B); fence(B, R);
}

/* ---------------- scenery ---------------- */
const TREE: Record<Season, string[]> = {
  spring: ["#f7b6c8", "#f39ab4", "#ffd6e2"], summer: ["#5bb04a", "#4a9e3d", "#78c35c"],
  autumn: ["#e8923a", "#d96e2c", "#f2b84b"], winter: ["#e8f0f4", "#d6e2ea", "#ffffff"],
};

export function drawDeco(c: CanvasRenderingContext2D, d: Deco, L: Look) {
  const p = iso(d.c + 0.5, d.r + 0.5), r = rng(d.seed);
  const sway = Math.sin(L.t * 1.2 + d.seed % 7) * 1.2;
  if (d.kind === "tree") {
    const s = 0.85 + r() * 0.35, cols = TREE[L.season];
    c.fillStyle = "rgba(40,30,60,.15)"; c.beginPath(); c.ellipse(p.x + 4, p.y + 2, 16 * s, 7 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#8a5a3b"; c.fillRect(p.x - 3 * s, p.y - 18 * s, 6 * s, 18 * s);
    if (L.season === "winter" && r() < 0.5) { // bare branches
      c.strokeStyle = "#7a4f2c"; c.lineWidth = 2; c.lineCap = "round";
      for (const [a, b] of [[-10, -32], [9, -30], [0, -40], [-5, -26]]) { c.beginPath(); c.moveTo(p.x, p.y - 16 * s); c.lineTo(p.x + a * s + sway, p.y + b * s); c.stroke(); }
      return;
    }
    const blobs: [number, number, number][] = [[0, -34, 15], [-10, -26, 11], [10, -26, 11], [0, -22, 12]];
    blobs.forEach(([x, y, rad], i) => {
      c.fillStyle = cols[i === 0 ? 0 : i === 3 ? 1 : 2 - (i & 1)];
      c.beginPath(); c.arc(p.x + x * s + sway * (i === 0 ? 1 : 0.6), p.y + y * s, rad * s, 0, 7); c.fill();
    });
    c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.arc(p.x - 5 * s + sway, p.y - 39 * s, 5 * s, 0, 7); c.fill();
    if (L.season === "summer" && r() < 0.4) { c.fillStyle = "#e84a5f"; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(p.x + (r() - 0.5) * 22 * s, p.y - (22 + r() * 16) * s, 2.2, 0, 7); c.fill(); } }
  } else if (d.kind === "pine") {
    const s = 0.85 + r() * 0.4;
    const g = L.season === "winter" ? ["#4d8a64", "#f4f8fb"] : L.season === "autumn" ? ["#3f7a4f", "#3f7a4f"] : ["#3f8f5a", "#3f8f5a"];
    c.fillStyle = "rgba(40,30,60,.15)"; c.beginPath(); c.ellipse(p.x + 4, p.y + 2, 12 * s, 5 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#7a4f2c"; c.fillRect(p.x - 2.5, p.y - 10 * s, 5, 10 * s);
    for (let i = 0; i < 3; i++) {
      const y = p.y - (10 + i * 11) * s, wdt = (15 - i * 4) * s;
      c.fillStyle = shade(g[0], i * 0.06); c.beginPath(); c.moveTo(p.x - wdt + sway * i * 0.3, y); c.lineTo(p.x + wdt + sway * i * 0.3, y); c.lineTo(p.x + sway * (i + 1) * 0.4, y - 18 * s); c.fill();
      if (L.season === "winter") { c.fillStyle = g[1]; c.beginPath(); c.moveTo(p.x - wdt * 0.5, y - 9 * s); c.lineTo(p.x + wdt * 0.5, y - 9 * s); c.lineTo(p.x + sway * (i + 1) * 0.4, y - 18 * s); c.fill(); }
    }
  } else if (d.kind === "bush") {
    const col = L.season === "winter" ? "#cfdde5" : L.season === "autumn" ? "#a7a33f" : "#5fae4a";
    for (const [x, y, rad] of [[-6, -6, 7], [6, -6, 7], [0, -10, 8]] as const) { c.fillStyle = shade(col, y === -10 ? 0.08 : 0); c.beginPath(); c.arc(p.x + x, p.y + y, rad, 0, 7); c.fill(); }
    if (L.season === "spring" || L.season === "summer") { c.fillStyle = r() < 0.5 ? "#ff8fab" : "#ffffff"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(p.x + (r() - 0.5) * 16, p.y - 4 - r() * 10, 1.6, 0, 7); c.fill(); } }
  } else if (d.kind === "flowers") {
    if (L.season === "winter") return;
    const cols = L.season === "autumn" ? ["#f2b84b", "#e8923a", "#c2412c"] : ["#ff8fab", "#ffd166", "#ffffff", "#b388ff", "#ff6b6b"];
    for (let i = 0; i < 5; i++) {
      const x = p.x + (r() - 0.5) * 30, y = p.y + (r() - 0.5) * 12;
      c.strokeStyle = "#4a8f3a"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sway * 0.4, y - 5); c.stroke();
      c.fillStyle = cols[(r() * cols.length) | 0]; c.beginPath(); c.arc(x + sway * 0.4, y - 6, 2.2, 0, 7); c.fill();
    }
  } else if (d.kind === "rock") {
    c.fillStyle = "#a9a7b4"; c.beginPath(); c.ellipse(p.x, p.y - 3, 8, 5, 0, 0, 7); c.fill();
    c.fillStyle = "#c9c7d2"; c.beginPath(); c.ellipse(p.x - 2, p.y - 5, 4, 2.5, 0, 0, 7); c.fill();
  } else if (d.kind === "lamp") {
    c.fillStyle = "#4a3b52"; c.fillRect(p.x - 1.5, p.y - 30, 3, 30); c.fillRect(p.x - 4, p.y - 2, 8, 3);
    const glow = L.night;
    if (glow > 0.2) { const g = c.createRadialGradient(p.x, p.y - 32, 1, p.x, p.y - 32, 40); g.addColorStop(0, `rgba(255,214,120,${0.55 * glow})`); g.addColorStop(1, "rgba(255,214,120,0)"); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y - 32, 40, 0, 7); c.fill(); }
    c.fillStyle = glow > 0.2 ? "#ffe08a" : "#fff6dd"; c.strokeStyle = "#4a3b52"; c.lineWidth = 1.5;
    rrect(c, p.x - 4.5, p.y - 39, 9, 10, 2); c.fill(); c.stroke();
    c.fillStyle = "#4a3b52"; c.beginPath(); c.moveTo(p.x - 6, p.y - 39); c.lineTo(p.x + 6, p.y - 39); c.lineTo(p.x, p.y - 44); c.fill();
  } else if (d.kind === "bench") {
    const a = iso(d.c + 0.2, d.r + 0.6), b = iso(d.c + 0.8, d.r + 0.6);
    c.strokeStyle = "#5a3a22"; c.lineWidth = 2; for (const q of [a, b]) { c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x, q.y - 7); c.stroke(); }
    c.strokeStyle = "#c2814a"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(a.x, a.y - 7); c.lineTo(b.x, b.y - 7); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(a.x - 2, a.y - 14); c.lineTo(b.x - 2, b.y - 14); c.stroke();
  }
}

export { TW, TH };
