// Flower drawing, ported from Karma Garden: petal shapes, palettes and gradients, growth from seed to bloom.
// Returns SVG markup.
import type { FlowerCfg } from "../../core/save";

export const PALS: [string, string, string, string][] = [
  ["Rose", "#e8577e", "#a8234d", "#ffc2d3"], ["Sunrise", "#f59e3b", "#c2410c", "#ffe08a"], ["Violet", "#9b5de5", "#5b2a9e", "#e9d6ff"],
  ["Golden", "#f5c518", "#b7791f", "#fff3b0"], ["Sky", "#5aa9e6", "#1f5f99", "#d6efff"], ["Coral", "#ff7a6b", "#c53b2c", "#ffd8cf"],
  ["Moonlight", "#f4f1ea", "#a99cc4", "#ffffff"], ["Ember", "#d7263d", "#6e0d1d", "#ffb27a"], ["Orchid", "#d63ab0", "#7a1a66", "#ffc9f2"],
];
export const GRADS = ["Solid", "Glow", "Tipped"];
export const SHAPES = ["Round", "Pointed", "Heart", "Frilled", "Spoon"];
export const SPECIES: { id: string; name: string; need: number; cfg: FlowerCfg }[] = [
  { id: "daisy", name: "Daisy", need: 0, cfg: { pal: 0, grad: 1, size: 1, count: 10, shape: 0, layers: 1 } },
  { id: "petunia", name: "Petunia", need: 1, cfg: { pal: 2, grad: 1, size: 1.05, count: 5, shape: 0, layers: 1 } },
  { id: "azalea", name: "Azalea", need: 3, cfg: { pal: 5, grad: 2, size: 1, count: 5, shape: 1, layers: 1 } },
  { id: "cactus", name: "Flowering cactus", need: 6, cfg: { pal: 8, grad: 1, size: 0.95, count: 14, shape: 1, layers: 2 } },
];
export const TOOLS = [
  { id: "can", name: "Watering can", what: "Color", sub: "Choose petal colors and gradients." },
  { id: "fert", name: "Fertilizer", what: "Size", sub: "Change bloom size and fullness." },
  { id: "food", name: "Plant food", what: "Petals", sub: "Choose petal shapes and layering." },
] as const;
export type ToolId = (typeof TOOLS)[number]["id"];
export const TOOLICON: Record<ToolId, string> = {
  can: '<svg viewBox="0 0 40 40"><path d="M8 16h18v16a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#5aa9e6" stroke="#1f5f99" stroke-width="2"/><path d="M26 20l10-8" stroke="#1f5f99" stroke-width="4" stroke-linecap="round"/><path d="M12 16a5 5 0 0 1 10 0" fill="none" stroke="#1f5f99" stroke-width="2.5"/><circle cx="37" cy="17" r="1.4" fill="#5aa9e6"/><circle cx="36" cy="21" r="1.4" fill="#5aa9e6"/></svg>',
  fert: '<svg viewBox="0 0 40 40"><path d="M9 10h22l-2 26H11z" fill="#c9a26a" stroke="#6e4520" stroke-width="2"/><path d="M9 10l3-5h16l3 5" fill="#e2c48e" stroke="#6e4520" stroke-width="2"/><path d="M20 30c-6-3-6-10 0-14 6 4 6 11 0 14z" fill="#4f9a3e"/></svg>',
  food: '<svg viewBox="0 0 40 40"><rect x="13" y="12" width="14" height="24" rx="3" fill="#e8577e" stroke="#a8234d" stroke-width="2"/><rect x="15" y="5" width="10" height="7" rx="2" fill="#f3c14a" stroke="#a8234d" stroke-width="2"/><circle cx="20" cy="24" r="4" fill="#fff3b0"/></svg>',
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (t: number) => 1 - (1 - t) ** 3;
let uid = 0;

export function petalPath(shape: number, W: number, L: number) {
  const f = (n: number) => n.toFixed(1);
  switch (shape) {
    case 1: return `M0 0C${f(W)} ${f(-L * .3)} ${f(W * .6)} ${f(-L * .75)} 0 ${f(-L)}C${f(-W * .6)} ${f(-L * .75)} ${f(-W)} ${f(-L * .3)} 0 0Z`;
    case 2: return `M0 0C${f(W)} ${f(-L * .3)} ${f(W * 1.1)} ${f(-L * .9)} ${f(W * .45)} ${f(-L)}C${f(W * .2)} ${f(-L * 1.02)} 0 ${f(-L * .92)} 0 ${f(-L * .86)}C0 ${f(-L * .92)} ${f(-W * .2)} ${f(-L * 1.02)} ${f(-W * .45)} ${f(-L)}C${f(-W * 1.1)} ${f(-L * .9)} ${f(-W)} ${f(-L * .3)} 0 0Z`;
    case 3: return `M0 0C${f(W)} ${f(-L * .25)} ${f(W * 1.05)} ${f(-L * .8)} ${f(W * .7)} ${f(-L * .92)}Q${f(W * .45)} ${f(-L * 1.06)} ${f(W * .2)} ${f(-L * .93)}Q0 ${f(-L * 1.07)} ${f(-W * .2)} ${f(-L * .93)}Q${f(-W * .45)} ${f(-L * 1.06)} ${f(-W * .7)} ${f(-L * .92)}C${f(-W * 1.05)} ${f(-L * .8)} ${f(-W)} ${f(-L * .25)} 0 0Z`;
    case 4: return `M0 0C${f(W * .3)} ${f(-L * .3)} ${f(W * .25)} ${f(-L * .55)} ${f(W * .65)} ${f(-L * .8)}C${f(W * .85)} ${f(-L * 1.04)} ${f(-W * .85)} ${f(-L * 1.04)} ${f(-W * .65)} ${f(-L * .8)}C${f(-W * .25)} ${f(-L * .55)} ${f(-W * .3)} ${f(-L * .3)} 0 0Z`;
    default: return `M0 0C${f(W)} ${f(-L * .2)} ${f(W)} ${f(-L)} 0 ${f(-L)}C${f(-W)} ${f(-L)} ${f(-W)} ${f(-L * .2)} 0 0Z`;
  }
}

export function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function gradDef(id: string, cfg: FlowerCfg, layer: number) {
  const [, base, deep, light] = PALS[cfg.pal]; const b = mixHex(base, light, layer * .22);
  const st = [[[0, deep], [.35, b], [1, b]], [[0, light], [.6, b], [1, b]], [[0, deep], [.5, b], [1, light]]][cfg.grad];
  return `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">${st.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join("")}</linearGradient>`;
}

/** one flower head centred at 0,0; open 0..1 */
function head(sp: string, cfg: FlowerCfg, open: number, R: number) {
  const id = "fl" + (++uid); let defs = "", g = "";
  const o = ease(clamp(open));
  if (o <= 0.02) return { defs: "", g: `<ellipse rx="${R * .22}" ry="${R * .36}" cy="${-R * .2}" fill="#5e9e46"/><path d="M${-R * .12} ${-R * .45}Q0 ${-R * .75} ${R * .12} ${-R * .45}Z" fill="${PALS[cfg.pal][1]}"/>` };
  const count = sp === "petunia" || sp === "azalea" ? 5 : cfg.count;
  const layers = sp === "petunia" ? Math.min(cfg.layers, 2) : cfg.layers;
  const draw = (L: number, cnt: number, lay: number, rot0: number) => {
    let s = "";
    for (let l = lay - 1; l >= 0; l--) {
      const gid = id + "l" + l; defs += gradDef(gid, cfg, l); const sc = 1 - l * .24, LL = L * sc * (.35 + .65 * o);
      const W = LL * (sp === "petunia" ? .7 : Math.min(.62, 2.8 / cnt + .08)); const p = petalPath(cfg.shape, W, LL);
      for (let i = 0; i < cnt; i++) { const a = (360 / cnt * i + rot0 + l * 180 / cnt) * o; s += `<path d="${p}" transform="rotate(${a.toFixed(1)})" fill="url(#${gid})" stroke="${PALS[cfg.pal][2]}" stroke-opacity=".35" stroke-width=".8"/>`; }
    }
    return s;
  };
  if (sp === "azalea") {
    const spots = [[-R * .55, R * .05], [R * .55, R * .05], [0, -R * .45]];
    spots.forEach(([x, y], k) => {
      g += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${k * 24 - 24})">${draw(R * .62, 5, layers, 0)}`;
      for (let i = 0; i < 5; i++) { const a = -60 + i * 30; const ex = Math.sin(a * Math.PI / 180) * R * .55 * o, ey = -Math.cos(a * Math.PI / 180) * R * .55 * o; g += `<path d="M0 0Q${(ex * .3).toFixed(1)} ${(ey * .8).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${PALS[cfg.pal][2]}" stroke-width="1.1" fill="none"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="1.8" fill="#f3c14a"/>`; }
      g += `<circle r="${R * .08}" fill="${PALS[cfg.pal][2]}"/></g>`;
    });
    return { defs, g };
  }
  g = draw(R, count, layers, 0);
  if (sp === "petunia") { for (let i = 0; i < 5; i++) g += `<path d="M0 0L0 ${(-R * .55 * o).toFixed(1)}" transform="rotate(${72 * i})" stroke="${PALS[cfg.pal][2]}" stroke-width="1.4" opacity=".7"/>`; g += `<circle r="${R * .2}" fill="${mixHex(PALS[cfg.pal][2], "#000000", .35)}"/><circle r="${R * .08}" fill="#f6e27a"/>`; }
  else if (sp === "cactus") { for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; g += `<circle cx="${(Math.cos(a) * R * .13).toFixed(1)}" cy="${(Math.sin(a) * R * .13).toFixed(1)}" r="1.8" fill="#fff3b0"/>`; } g += `<circle r="${R * .1}" fill="#f3c14a"/>`; }
  else { defs += `<radialGradient id="${id}c"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#d9961c"/></radialGradient>`; g += `<circle r="${(R * .27 * (.5 + .5 * o)).toFixed(1)}" fill="url(#${id}c)"/>`; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = R * .16 * Math.sqrt(i / 9); g += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="1.3" fill="#a8641a"/>`; } }
  return { defs, g };
}

function leaf(x: number, y: number, side: number, s: number) {
  return `<path d="M0 0C${10 * side} -10 ${26 * side} -8 ${32 * side} -2C${24 * side} 6 ${10 * side} 6 0 0Z" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(2)})" fill="#5aa847" stroke="#2f6b26" stroke-width="1.2"/><path d="M0 0L${28 * side * s} ${-2 * s}" stroke="#2f6b26" stroke-width="1" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"/>`;
}

/** the whole plant in a 200×240 box, in a terracotta pot; g = growth 0..1 */
export function plantSVG(sp: string, cfg: FlowerCfg, g: number, pot = true) {
  const gy = 196, cx = 100; let defs = "", out = "";
  const wrap = () => `<svg viewBox="0 0 200 240" aria-hidden="true"><defs>${defs}</defs>${out}${pot ? POT : ""}</svg>`;
  if (pot) out += `<ellipse cx="100" cy="198" rx="54" ry="10" fill="#6e4a2e"/>`;
  if (g < 0.05) { out += `<ellipse cx="100" cy="${gy}" rx="8" ry="5" fill="#a8742f" stroke="#5e3a17" stroke-width="1.5"/>` + (g > 0.01 ? `<path d="M100 ${gy - 3}q2 -8 7 -9" stroke="#6cbf55" stroke-width="2.5" fill="none" stroke-linecap="round"/>` : ""); return wrap(); }
  const R = 40 * cfg.size, bud = clamp((g - .38) / .28), open = clamp((g - .66) / .34);
  if (sp === "cactus") {
    const h = 20 + 110 * ease(clamp((g - .04) / .62)), w = 20 + 18 * ease(clamp(g / .6));
    if (g > .3) { const a = ease(clamp((g - .3) / .3)); out += `<path d="M${cx - w / 2} ${gy - h * .45}h${-14 * a}a8 8 0 0 0 -8 8 M${cx - w / 2 - 14 * a} ${gy - h * .45}v${-30 * a}" stroke="#3f8a3a" stroke-width="${12 * a + 1}" stroke-linecap="round" fill="none"/><path d="M${cx + w / 2} ${gy - h * .3}h${12 * a}v${-26 * a}" stroke="#3f8a3a" stroke-width="${11 * a + 1}" stroke-linecap="round" fill="none"/>`; }
    out += `<rect x="${cx - w / 2}" y="${gy - h}" width="${w}" height="${h + 4}" rx="${w / 2}" fill="#4f9a3e" stroke="#2f6b26" stroke-width="1.5"/>` + [-.25, 0, .25].map(k => `<path d="M${cx + k * w} ${gy - h + 6}V${gy}" stroke="#2f6b26" stroke-width="1.2" opacity=".6"/>`).join("");
    for (let y = gy - h + 12; y < gy - 4; y += 14) out += `<path d="M${cx - w / 2} ${y}l-4 -2M${cx + w / 2} ${y + 6}l4 -2" stroke="#f0ead0" stroke-width="1"/>`;
    if (bud > 0) { const hd = head(sp, cfg, open, R * (.45 + .55 * bud)); defs += hd.defs; out += `<g transform="translate(${cx},${gy - h - 4})">${hd.g}</g>`; }
    return wrap();
  }
  const h = 12 + 120 * ease(clamp((g - .04) / .62)), tx = cx + 8 * Math.sin(g * 3), ty = gy - h;
  out += `<path d="M${cx} ${gy}Q${cx - 10} ${gy - h * .5} ${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="#3f8a3a" stroke-width="${(3 + 3 * g).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
  ([[.12, .28, -1], [.25, .5, 1], [.4, .7, -1]] as const).forEach(([t, at, side]) => { if (g > t) { const s = ease(clamp((g - t) / .2)) * (sp === "azalea" ? .8 : 1); out += leaf(cx - 5 * (1 - at) + side, gy - h * at, side, s); } });
  if (g < .2 && !bud) out += `<path d="M${tx} ${ty}q-6 -4 -12 -2q6 6 12 2zM${tx} ${ty}q6 -5 12 -3q-6 7 -12 3z" fill="#6cbf55"/>`;
  if (bud > 0) { const hd = head(sp, cfg, open, R * (.45 + .55 * bud)); defs += hd.defs; out += `<g transform="translate(${tx.toFixed(1)},${(ty - 2).toFixed(1)})">${hd.g}</g>`; }
  return wrap();
}

const POT = `<path d="M52 196h96l-10 40H62z" fill="#d9784a"/><path d="M52 196h96l-1.6 6.5H53.6z" fill="#b85f37" opacity=".6"/><rect x="46" y="186" width="108" height="14" rx="4" fill="#e88a5a"/><rect x="46" y="186" width="108" height="4" rx="2" fill="#f4a57a"/>`;
