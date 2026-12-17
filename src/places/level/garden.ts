// Posy's garden, the picture for "growing word" levels: one big flower per chain of words. Every word gives the bed
// a wiggle and its own flower a growth spurt; a chain's last (secret) word bursts it into bloom; winning opens them all.
import { drawWalker, villager } from "../../people/villagers";
import { inked, INK } from "../../town/ink";
import { bar, bloom, BLOOMS, oval } from "../../town/props";
import type { Level } from "./levels";
import { progressOf, type LevelState } from "./logic";
type Ctx = CanvasRenderingContext2D;
const TALL = [7, 34, 64, 100], FIELD = 26, BASE = 248;
export const flowerX = (i: number) => 46 + i * 92;
/** 0 → 1 with a big overshoot */
export const spring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-4.2 * t) * Math.cos(11 * t));
const wobble = (t: number, amp: number) => (t <= 0 ? 0 : Math.exp(-3.4 * t) * Math.sin(15 * t) * amp);

function face(c: Ctx, y = 0) { for (const s of [-1, 1]) oval(c, s * 4.5, y - 1.5, 1.7, 2.3, INK); c.strokeStyle = INK; c.lineWidth = 1.6; c.lineCap = "round"; c.beginPath(); c.arc(0, y + 1, 3.6, 0.3, Math.PI - 0.3); c.stroke(); }
function ring(c: Ctx, n: number, r: number, a: number, b: number, f: string, off = 0) { for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * 6.283 + off); c.translate(0, -r); oval(c, 0, 0, a, b, f); c.restore(); } }
const HEADS: ((c: Ctx) => void)[] = [
  c => { ring(c, 12, 18, 5.6, 11, "#fff"); oval(c, 0, 0, 12, 12, "#ffcf33"); face(c); },
  c => { for (const [x, r, f] of [[-11, -0.3, "#f0436a"], [11, 0.3, "#f0436a"], [0, 0, "#ff6f8f"]] as const) { c.save(); c.translate(x, -4); c.rotate(r); oval(c, 0, 0, 11, 22, f); c.restore(); } oval(c, 0, 9, 19, 13, "#ff6f8f"); face(c, 7); },
  c => { ring(c, 14, 19, 5, 12, "#f59a16"); ring(c, 14, 17, 5, 11, "#ffc928", 0.22); oval(c, 0, 0, 13, 13, "#9a5a24"); face(c); },
  c => { ring(c, 5, 15, 12, 13, "#a873f2"); ring(c, 5, 11, 6, 8, "#c9a4ff"); oval(c, 0, 0, 10.5, 10.5, "#ffe07a"); face(c); },
  c => { ring(c, 11, 19, 7, 10, "#ff7a3d"); ring(c, 9, 12, 6.5, 9, "#ffa057", 0.3); oval(c, 0, 0, 11, 11, "#ffd27a"); face(c); },
];
const BUDS = ["#fff3f7", "#f0436a", "#ffc928", "#a873f2", "#ff7a3d"];

export class Garden {
  private stage: number[]; private was: number[]; private since: number[]; private field: number[]; private shook = -9;
  private L: Level;
  constructor(L: Level, st: LevelState) {
    this.L = L;
    this.stage = L.chains!.map(c => (st.won ? 3 : this.reached(c, st))); this.was = [...this.stage]; this.since = this.stage.map(() => -9);
    const done = Math.round((st.won ? 1 : progressOf(L, st)) * FIELD);
    this.field = Array.from({ length: FIELD }, (_, i) => (i < done ? -9 : Infinity));
  }
  private reached(chain: string[], st: LevelState) { return st.found.includes(chain[2]) ? 3 : chain.filter(w => st.found.includes(w)).length; }
  /** grow to match the words found. Returns the flower that just bloomed, or -1. */
  grow(st: LevelState, t: number): number {
    let opened = -1, n = 0;
    this.shook = t;
    this.L.chains!.forEach((c, i) => {
      const to = st.won ? 3 : this.reached(c, st); if (to === this.stage[i]) return;
      if (to === 3 && opened < 0) opened = i;
      this.was[i] = this.stage[i]; this.stage[i] = to; this.since[i] = t + (st.won ? 0.45 + n++ * 0.16 : 0);
    });
    const done = Math.round((st.won ? 1 : progressOf(this.L, st)) * FIELD); n = 0;
    this.field = this.field.map((at, i) => (i < done && at === Infinity ? t + (st.won ? 0.4 : 0) + n++ * 0.05 : at));
    return opened;
  }
  reset(st: LevelState) { Object.assign(this, new Garden(this.L, st)); }

  draw(c: Ctx, t: number) {
    const sprouts = this.L.id === "seeds"; // part 1 raises green sprouts behind; part 2 opens them
    inked(c, "g:soil", "1", [0, 0, 550, 270], g => { for (const [y, h] of [[178, 14], [202, 15], [236, 24]]) { g.fillStyle = "#8a5330"; g.beginPath(); g.roundRect(6, y, 444, h, h / 2); g.fill(); g.fillStyle = "#a5683f"; g.beginPath(); g.roundRect(12, y + 1, 432, h * 0.4, 4); g.fill(); } }, 2.2);
    for (let i = 0; i < FIELD; i++) {
      const j = i % 2, x = 24 + (i >> 1) * 33 + j * 12, y = 185 + j * 24, k = spring(t - this.field[i]), col = (i * 2 + j) % 5;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.7 + i) * 0.05);
      if (!sprouts || k > 0) { c.save(); if (sprouts) c.scale(1.5 - k * 0.5, k); inked(c, "g:sprout", "1", [-12, -22, 12, 4], g => { bar(g, 0, 0, 0, -14, 3, "#3f9a34"); oval(g, -5, -12, 6, 3.2, "#6cc04a"); oval(g, 5, -15, 6, 3.2, "#4fa53a"); }, 1.6); c.restore(); }
      if (!sprouts && k > 0) { c.translate(0, -19); c.scale(k, k); inked(c, "g:small" + col, "1", [-13, -13, 13, 13], g => bloom(g, 0, 0, BLOOMS[col], 5.5), 1.6); }
      c.restore();
    }
    for (let i = 0; i < this.stage.length; i++) this.flower(c, i, t);
    c.save(); c.translate(498, 250); c.scale(2.1, 2.1); drawWalker(c, villager("posy"), 0, 0, -1, null, t); c.restore();
  }
  private flower(c: Ctx, i: number, t: number) {
    const a = t - this.since[i], to = this.stage[i], began = a > 0, k = began ? spring(a) : 0;
    const high = TALL[this.was[i]] + (TALL[to] - TALL[this.was[i]]) * k, look = began ? to : this.was[i];
    const w = wobble(a, to === 3 ? 0.42 : 0.26) + wobble(t - this.shook - i * 0.05, 0.09); // its own spurt, plus a nudge from any word
    c.save(); c.translate(flowerX(i), BASE); c.scale(1 - w * 0.7, 1 + w); c.rotate(Math.sin(t * 1.4 + i * 1.3) * 0.035);
    const bend = Math.sin(t * 1.1 + i) * 4;
    if (look > 0) {
      for (const [lw, f] of [[11, INK], [6.5, "#4fa53a"]] as const) { c.strokeStyle = f; c.lineWidth = lw; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(bend, -high * 0.5, 0, -high); c.stroke(); }
      for (let n = 0; n < Math.min(2, look); n++) for (const s of [-1, 1]) { c.save(); c.translate(0, -8 - n * 24); c.scale(s * (look > n + 1 ? 1 : 0.85), 1); inked(c, "g:leaf", "1", [-3, -18, 32, 6], g => { g.save(); g.rotate(-0.45); oval(g, 14, 0, 14, 6, "#6cc04a"); bar(g, 4, 0, 22, 0, 1.2, "#3f9a34"); g.restore(); }, 2); c.restore(); }
    } else { inked(c, "g:mound", "1", [-22, -14, 22, 8], g => { oval(g, 0, 0, 16, 8, "#b4754a"); oval(g, 0, -5, 4, 3, "#6cc04a"); }, 2); }
    if (look === 2) { c.translate(0, -high - 6); inked(c, "g:bud" + i, "1", [-15, -20, 15, 16], g => { oval(g, 0, -3, 9, 13, BUDS[i % 5]); oval(g, 0, 6, 9.5, 7, "#4fa53a"); }, 2); }
    if (look === 3) { const s = began ? 0.35 + 0.75 * k : 1; c.translate(0, -high - 8); c.rotate(wobble(a, 0.5)); c.scale(s, s); inked(c, "g:head" + i, "1", [-38, -38, 38, 38], g => HEADS[i % 5](g), 2.4); }
    c.restore();
  }
}
