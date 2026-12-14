// Isometric projection. A tile is TW×TH pixels on screen; tile (c, r) has its top corner at iso(c, r).
// c grows toward the lower right, r toward the lower left. Things nearer the viewer have a larger c + r.
export const TW = 64, TH = 32;
export type P = { x: number; y: number };
export const iso = (c: number, r: number): P => ({ x: (c - r) * (TW / 2), y: (c + r) * (TH / 2) });
export function fromIso(x: number, y: number) {
  const a = x / (TW / 2), b = y / (TH / 2);
  return { c: (a + b) / 2, r: (b - a) / 2 };
}
export const lerpP = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const up = (p: P, h: number): P => ({ x: p.x, y: p.y - h });

export function poly(c: CanvasRenderingContext2D, pts: P[], fill?: string, stroke?: string, lw = 1) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); }
}

/** the four ground corners of a w×d footprint at (c, r): top, right, bottom, left */
export const footprint = (c: number, r: number, w: number, d: number) => ({
  T: iso(c, r), R: iso(c + w, r), B: iso(c + w, r + d), L: iso(c, r + d),
});

export function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
export const shade = (c: string, t: number) => (t < 0 ? mix(c, "#2a1d2e", -t) : mix(c, "#fffaf0", t));
