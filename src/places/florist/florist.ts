// Posy's Florist, the daily flower order: three wheels (The Seed, The Growth, The Bloom) grow one flower in the shared
// puzzle screen (places/level). Then you style it to match the order and put it in the shop window.
import { dayKey } from "../../core/date";
import { pick, seeded } from "../../core/rng";
import { S, save, type FlowerCfg } from "../../core/save";
import { floristDay } from "../../words/generators/wheel";
import { finish, pay } from "../../quests/rewards";
import { dialog } from "../../ui/dialog";
import { h } from "../../ui/dom";
import { sfx } from "../../ui/sfx";
import type { Level } from "../level/levels";
import { GRADS, PALS, petalPath, plantSVG, SHAPES, SPECIES } from "./flower";

export const ROUNDS = ["The Seed", "The Growth", "The Bloom"];
const CUSTOMERS = ["Pip", "Rosie", "Mayor Rowan", "Quill", "Saffron", "Moss", "Honey"];
const roundKey = (day: string, i: number) => `${day}:florist-${i + 1}`;

/** today's order: a color and (sometimes) a petal shape */
export function floristOrder(day = dayKey()) {
  const r = seeded(day, "florist-order"), grown = S.flowers.filter(f => f.day !== day).length; // today's own flower must not change today's order
  const sp = pick(r, SPECIES.filter(s => grown >= s.need)), pal = Math.floor(r() * PALS.length);
  const shape = r() < 0.5 ? Math.floor(r() * SHAPES.length) : -1;
  return { who: pick(r, CUSTOMERS), sp: sp.id, pal, shape };
}
export const orderText = (o: ReturnType<typeof floristOrder>) =>
  `${/^[aeiou]/i.test(PALS[o.pal][0]) ? "an" : "a"} ${PALS[o.pal][0].toLowerCase()} ${SPECIES.find(s => s.id === o.sp)!.name.toLowerCase()}${o.shape >= 0 ? ` with ${SHAPES[o.shape].toLowerCase()} petals` : ""}`;
const matches = (c: FlowerCfg, o: ReturnType<typeof floristOrder>) => c.pal === o.pal && (o.shape < 0 || c.shape === o.shape);

/** the potted plant as a picture for the scene beside the wheel, redrawn only when it has grown */
function picture(sp: string, cfg: FlowerCfg) {
  let shown: HTMLImageElement | null = null, want = -1;
  return (g: number) => {
    const k = Math.round(g * 24);
    if (k !== want) { want = k; const im = new Image(); im.onload = () => { if (want === k) shown = im; }; im.src = "data:image/svg+xml," + encodeURIComponent(plantSVG(sp, cfg, k / 24).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" ')); }
    return shown;
  };
}
/** the next wheel to play today, or null when the flower has bloomed */
export function floristRound(day: string): Level | null {
  const old = (S.puzzles[`${day}:florist`]?.extra as any)?.st?.found as string[][] | undefined; // saves from the first version of the shop
  const rounds = floristDay(day);
  rounds.forEach((r, i) => { if (old?.[i]?.length && !S.puzzles[roundKey(day, i)]) S.puzzles[roundKey(day, i)] = { found: old[i], done: old[i].length >= r.target }; });
  const i = rounds.findIndex((_, i) => !S.puzzles[roundKey(day, i)]?.done);
  if (i < 0) return null;
  const r = rounds[i], o = floristOrder(day), pic = picture(o.sp, SPECIES.find(s => s.id === o.sp)!.cfg);
  return { id: `florist-${i + 1}`, daily: day, kind: "count", target: r.target, title: ROUNDS[i], part: [i + 1, 3], giver: "posy", letters: r.letters.toLowerCase(), words: r.common.filter(w => w !== r.root), secrets: { [r.root]: "It uses every letter" }, time: 150 + i * 30, art: "florist",
    goal: i === 0 ? `${o.who} would love ${orderText(o)}. Any ${r.target} words will get it growing!` : i === 1 ? `Look, a stem! ${r.target} more words, please.` : `Buds! ${r.target} words and it will bloom.`,
    aim: ["wake up the seed", "grow the stem", "open the flower"][i], won: [["It’s sprouting!", "A little green stem is poking out."], ["Look at it grow!", "There are buds on it already."], ["It bloomed!", `Now make it just right for ${o.who}.`]][i] as [string, string],
    next: i < 2 ? `Next: ${ROUNDS[i + 1]}` : "Style the Flower", plant: k => pic((i + k) / 3) };
}

/** The last step: color, size and petals. `done` runs once the flower is in the window. */
export function styleFlower(done: () => void) {
  const day = dayKey(), o = floristOrder(day), P = (S.puzzles[`${day}:florist`] ||= { found: [] }), base = SPECIES.find(s => s.id === o.sp)!.cfg;
  const cfg: FlowerCfg = { ...base, ...((P.extra as any)?.cfg ?? (P.extra as any)?.st?.cfg) }, small = o.sp === "petunia" || o.sp === "azalea";
  const prev = h("div", { class: "fPrev" }), opts = h("div", { class: "fOpts" }), want = h("p", { class: "fWant" });
  const paint = () => {
    prev.innerHTML = plantSVG(o.sp, cfg, 1);
    const tick = (ok: boolean) => (ok ? "✅" : "○");
    want.innerHTML = `${o.who} would love: <b>${tick(cfg.pal === o.pal)} ${PALS[o.pal][0]}</b>${o.shape >= 0 ? ` <b>${tick(cfg.shape === o.shape)} ${SHAPES[o.shape]} petals</b>` : ""}`;
  };
  const choices = (k: "pal" | "grad" | "shape" | "layers", items: { label: string; html?: string; v: number; css?: string }[]) => {
    const row = h("div", { class: "fRow" }), mark = () => row.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(cfg[k] === items[i].v)));
    row.append(...items.map(x => h("button", { class: x.css ? "fSw" : "fChip", style: x.css, title: x.label, "aria-label": x.label, html: x.html ?? (x.css ? "" : x.label), onclick: () => { cfg[k] = x.v; sfx("tap"); mark(); keep(); } }))); mark(); return row;
  };
  const slide = (k: "size" | "count", label: string, min: number, max: number, step: number) => { const i = h("input", { type: "range", min, max, step, value: cfg[k], "aria-label": label, oninput: () => { cfg[k] = +i.value; keep(); } }) as HTMLInputElement; return h("label", { class: "fRange" }, label, i); };
  const keep = () => { P.extra = { cfg } as any; save(); paint(); };
  opts.append(
    h("h3", {}, "Color"), choices("pal", PALS.map((p, v) => ({ label: p[0], v, css: `background:radial-gradient(${p[3]},${p[1]} 60%,${p[2]})` }))), choices("grad", GRADS.map((label, v) => ({ label, v }))),
    h("h3", {}, "Petals"), choices("shape", SHAPES.map((label, v) => ({ label, v, html: `<svg viewBox="-14 -30 28 32" width="18" height="20"><path d="${petalPath(v, 9, 26)}" fill="#e8577e"/></svg>${label}` }))), choices("layers", (o.sp === "petunia" ? [1, 2] : [1, 2, 3]).map(v => ({ label: `${v} layer${v > 1 ? "s" : ""}`, v }))),
    h("h3", {}, "Size"), slide("size", "Bloom", 0.75, 1.35, 0.05), ...(small ? [] : [slide("count", "Petals", 5, 18, 1)]));
  paint();
  dialog("Style the Flower", [want, h("div", { class: "fStyle" }, prev, opts)], [
    { label: "Put It in the Window", kind: "green", run: () => {
      if (!finish("florist")) return;
      const ok = matches(cfg, o); P.extra = { cfg } as any;
      S.flowers.push({ sp: o.sp, cfg: { ...cfg }, day, words: ROUNDS.reduce((n, _, i) => n + (S.puzzles[roundKey(day, i)]?.found.length ?? 0), 0) });
      const line = pay(40 + (ok ? 20 : 0), { petals: 3 + (ok ? 2 : 0) }); sfx("win");
      dialog(ok ? "A perfect match!" : "In the window!", [h("div", { class: "fPrev", html: plantSVG(o.sp, cfg, 1) }), h("p", {}, ok ? `That’s exactly what ${o.who} wanted.` : `Not quite the order, but ${o.who} loves it anyway.`), h("p", {}, `The town thanks you: ${line}`)], [{ label: "Back to Town", kind: "green" }], done);
    } }, { label: "Back to Town" }]);
}
/** today's finished flower, for a visit after the work is done */
export function showFlower() {
  const f = S.flowers.find(f => f.day === dayKey());
  dialog("Posy’s Florist", [...(f ? [h("div", { class: "fPrev", html: plantSVG(f.sp, f.cfg, 1) })] : []), h("p", {}, "Today’s flower is in the window. Come back tomorrow for a new order!")], [{ label: "Back to Town", kind: "green" }]);
}
export const floristStatus = () => {
  const day = dayKey(); if (S.puzzles[`${day}:florist`]?.done) return "done";
  const n = ROUNDS.filter((_, i) => S.puzzles[roundKey(day, i)]?.done).length;
  return n === 3 ? "Ready to style" : n || S.puzzles[roundKey(day, 0)]?.found.length ? ROUNDS[n] : "new";
};
