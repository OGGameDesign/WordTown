// The look of the reference art: every object gets one dark ink outline around its whole shape. The object is
// drawn once to its own canvas, outlined, and kept until its key changes, so the town stays quick to draw.
type Ctx = CanvasRenderingContext2D;
const Q = 3, cache = new Map<string, { key: string; cv: HTMLCanvasElement }>();
export const INK = "#3a1f14";
const blank = (w: number, h: number) => { const v = document.createElement("canvas"); v.width = Math.ceil(w * Q); v.height = Math.ceil(h * Q); return v; };

/** Draw `paint` (in world coordinates) with an ink outline. box: left, top, right, bottom in the same coordinates. */
export function inked(c: Ctx, slot: string, key: string, box: [number, number, number, number], paint: (c: Ctx) => void, width = 1.5) {
  const [l, t, r, b] = box, w = r - l, h = b - t;
  let e = cache.get(slot);
  if (!e || e.key !== key) {
    const art = blank(w, h), a = art.getContext("2d")!;
    a.setTransform(Q, 0, 0, Q, -l * Q, -t * Q); paint(a);
    const sil = blank(w, h), s = sil.getContext("2d")!;
    s.drawImage(art, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = INK; s.fillRect(0, 0, sil.width, sil.height);
    const cv = blank(w, h), o = cv.getContext("2d")!;
    for (let i = 0; i < 12; i++) o.drawImage(sil, Math.cos(i * Math.PI / 6) * width * Q, Math.sin(i * Math.PI / 6) * width * Q);
    o.drawImage(art, 0, 0);
    cache.set(slot, (e = { key, cv }));
  }
  c.drawImage(e.cv, l, t, w, h);
}
