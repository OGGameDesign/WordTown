// The opening: the whole town under a storm, one last bolt, then what was left when the sky cleared, and the villagers
// running out to see it. Every frame is the real town (Town.picture), so the last one melts straight into the game.
import "./storm.css";
import { S } from "../core/save";
import { h, reduced } from "../ui/dom";
import { hush, Loop } from "../ui/music";
import { thunder } from "../ui/sfx";
import { villager } from "../people/villagers";
import { sfx } from "../ui/sfx";
import { iso } from "./iso";
import { HOMES, PLACES } from "./map";
import type { Town, Walker } from "./scene";

type Ctx = CanvasRenderingContext2D;
const STRIKES = [1.3, 3.3, 5.1, 7], BREAK = 7.12; // seconds; the last strike ends the first frame
/** what everyone says as they come out, in order. These set up the quests, so keep them in step with quests/story.ts. */
const CHATTER: [who: string, line: string][] = [
  ["posy", "My flowers! The whole field, washed away!"],
  ["builder", "Biscuit? Here, boy! Has anyone seen my dog?"],
  ["rosie", "The bridge is gone! How will my coffee delivery get here?"],
  ["honey", "Not one bun left in the whole bakery!"],
  ["clerk", "One fountain, six lanterns… oh, this is a long list."],
  ["mayor", "Is everyone all right? Good. Then let’s fix this town!"],
];
const TALK = BREAK + 4.4, EACH = 2.2, STAY = 2.75, RUN = 3.4; // when the first one speaks, the gap, how long a line stays, tiles per second
const LAST = TALK + (CHATTER.length - 1) * EACH, END = LAST + 3.2;
const rain = new Loop("rain.mp3");
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/** lightning's light: a flash and one fainter flicker. Never more than two in a second, to be safe for sensitive eyes. */
const flashAt = (t: number) => STRIKES.reduce((m, s) => { const d = t - s; return Math.max(m, d < 0 || d > 1.2 ? 0 : d < 0.1 ? 1 : d < 0.2 ? 0.2 : 0.75 * Math.exp(-(d - 0.2) * 6)); }, 0);

function tinted(pic: HTMLCanvasElement, layers: [GlobalCompositeOperation, string][]) {
  const c = pic.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [op, col] of layers) { c.globalCompositeOperation = op; c.fillStyle = col; c.fillRect(0, 0, pic.width, pic.height); }
  c.globalCompositeOperation = "source-over";
  return pic;
}

/** lamplight in the windows and the street, so the town still looks lived in */
function lamps(c: Ctx, at: { x: number; y: number; r: number }[], dpr: number) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = "color-dodge";
  for (const { x, y, r } of at) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,178,84,.62)"); g.addColorStop(0.4, "rgba(255,150,60,.28)"); g.addColorStop(1, "rgba(255,140,50,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.globalCompositeOperation = "source-over";
}

/** a forked bolt from the clouds down to (x, y) */
function bolt(x: number, y: number): [number, number][][] {
  const jag = (a: [number, number], b: [number, number], rough: number): [number, number][] => {
    if (rough < 5) return [a, b];
    const m: [number, number] = [(a[0] + b[0]) / 2 + (Math.random() - 0.5) * rough, (a[1] + b[1]) / 2 + (Math.random() - 0.5) * rough * 0.4];
    return [...jag(a, m, rough / 2).slice(0, -1), ...jag(m, b, rough / 2)];
  };
  const main = jag([x + (Math.random() - 0.5) * y * 0.5, -20], [x, y], y * 0.3), out = [main];
  for (const k of [0.3, 0.5, 0.68]) { const p = main[Math.floor(main.length * k)], s = Math.random() < 0.5 ? -1 : 1, l = y * (0.14 + Math.random() * 0.16); out.push(jag(p, [p[0] + s * l, p[1] + l * 1.1], l * 0.35)); }
  return out;
}
function drawBolt(c: Ctx, paths: [number, number][][], a: number) {
  c.save(); c.globalCompositeOperation = "lighter"; c.lineJoin = c.lineCap = "round";
  paths.forEach((p, i) => {
    for (const [w, col, o] of [[26, "#5a78ff", 0.14], [12, "#8fa8ff", 0.3], [i ? 2 : 4.5, "#ffffff", 1]] as const) {
      c.globalAlpha = a * o; c.strokeStyle = col; c.lineWidth = i ? w * 0.6 : w;
      c.beginPath(); p.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    }
  });
  c.restore();
}

/** Plays the opening over everything else. `arrive` runs as the last frame starts to fade, to bring up the town beneath. */
export function playStorm(town: Town, arrive: () => void) {
  const cv = h("canvas", { "aria-hidden": "true" }) as HTMLCanvasElement, c = cv.getContext("2d")!;
  const words = h("p", { class: "stormWords", role: "status" });
  const skip = h("button", { class: "gloss blue stormSkip", onclick: () => finish() }, "Skip");
  const el = h("div", { class: "storm", role: "dialog", "aria-modal": "true", "aria-label": "The storm" }, cv, h("i", { class: "bar top" }), h("i", { class: "bar bottom" }), words, skip);
  const still = reduced.matches;
  let dark: HTMLCanvasElement, lit: HTMLCanvasElement, W = 0, H = 0, hits: [number, number][] = [];
  const glow = (g: Ctx) => lamps(g, town.lights(), dark.width / W);
  const paint = () => {
    W = innerWidth; H = innerHeight;
    dark = tinted(town.picture(true, 23), [["saturation", "rgba(90,90,100,.35)"], ["multiply", "#7f8cb4"]]);
    glow(dark.getContext("2d")!);
    lit = tinted(town.picture(true, 12), [["saturation", "rgba(120,120,130,.55)"], ["multiply", "#b4c2f0"]]);
    cv.width = dark.width; cv.height = dark.height;
    const b = town.onScreen("bridge");
    hits = [[W * 0.84, H * 0.3], [W * 0.14, H * 0.34], [W * 0.62, H * 0.26], [Math.max(W * 0.1, b.x), b.y + 8]]; // the last one takes out the bridge
  };
  paint();

  const drops = Array.from({ length: Math.min(520, Math.round((W * H) / 2300)) }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() }));
  const rings = Array.from({ length: 46 }, () => ({ x: Math.random(), y: 0.2 + Math.random() * 0.8, a: Math.random() }));
  const puffs = Array.from({ length: 22 }, (_, i) => ({ x: i / 21, y: 0.06 + Math.random() * 0.14, r: 0.17 + Math.random() * 0.12, v: 0.004 + Math.random() * 0.012 }));
  let t = 0, last = performance.now(), struck = 0, forks: [number, number][][] = [], done = false, line = "";

  // everyone starts at a nearby door, hidden, and runs to where the game will find them
  const doors = [...PLACES, ...HOMES].map(p => p.front);
  const cast = town.walkers.map((w, i) => {
    const end: [number, number] = [Math.floor(w.c), Math.floor(w.r)], n = CHATTER.findIndex(x => x[0] === w.v.id);
    const ways = doors.map(d => [d, ...town.route(d, end)]).filter(p => p.length > 3 && p.length < 10).sort((a, b) => a.length - b.length);
    const path = ways[i % Math.max(1, Math.min(3, ways.length))] ?? [end], takes = (path.length - 1) / RUN;
    w.fade = 0; w.path = [];
    return { w, path, at: (n >= 0 ? TALK + n * EACH : TALK + 1 + ((i * 2.7) % (LAST - TALK))) - takes - 0.1 };
  });
  const place = (w: Walker, path: [number, number][], k: number) => { // k tiles along the path
    const i = Math.min(Math.max(0, Math.floor(k)), path.length - 1), a = path[i], b = path[i + 1] ?? a, q = k - i, done = i >= path.length - 1;
    w.c = a[0] + 0.5 + (done ? 0 : (b[0] - a[0]) * q); w.r = a[1] + 0.5 + (done ? 0 : (b[1] - a[1]) * q);
    const sx = b[0] - a[0] - (b[1] - a[1]); if (sx) w.dir = sx > 0 ? 1 : -1;
    w.step = done ? null : k * 4.4;
  };
  const stage = (over = false) => {
    for (const { w, path, at } of cast) {
      place(w, path, over || still ? 99 : Math.max(0, (t - at) * RUN));
      if (over) delete w.fade; else w.fade = Math.max(0, Math.min(1, (t - at) / 0.25));
    }
  };
  const live = document.createElement("canvas"), cam = town.home(), said: HTMLElement[] = [];
  /** who is talking, or -1 */
  const turn = () => (t < TALK - 0.5 || t > END - 1.5 ? -1 : Math.max(0, Math.min(CHATTER.length - 1, Math.floor((t - TALK + 0.5) / EACH))));
  const chatter = (dt: number) => {
    if (done) return live; // the game has the villagers now: just fade out on the last picture
    stage();
    const home = town.home(), n = turn(), who = n < 0 ? null : cast.find(x => x.w.v.id === CHATTER[n][0])!, zoom = innerWidth < 600 ? 1.2 : 1.45;
    if (!still) {
      const end = who && who.path[who.path.length - 1], p = end ? iso(end[0] + 0.5, end[1] + 0.5) : home, k = 1 - Math.exp(-dt * 3.2);
      // lean toward whoever is speaking, leaving room above for their words
      cam.x += ((who ? home.x + (p.x - home.x) * 0.8 : home.x) - cam.x) * k; cam.y += ((who ? home.y + (p.y - 50 - home.y) * 0.8 : home.y) - cam.y) * k;
      cam.z += ((who ? home.z * zoom : home.z) - cam.z) * k;
      if (t < TALK - 0.6) { cam.x = home.x; cam.y = home.y; cam.z = home.z * (1.07 - 0.07 * ease((t - BREAK) / 3.6)); }
    }
    CHATTER.forEach(([id, text], i) => {
      const from = TALK + i * EACH, on = t >= from && t < from + STAY;
      if (on && !said[i]) { said[i] = h("div", { class: "cry" }, h("b", { style: `background:${villager(id).accent}` }, villager(id).name), h("span", {}, text)); el.append(said[i]); sfx("tap"); }
      const b = said[i]; if (!b) return;
      b.classList.toggle("gone", !on);
      const w = cast.find(x => x.w.v.id === id)!.w, p = iso(w.c, w.r), half = b.offsetWidth / 2 + 12;
      const x = (p.x - cam.x) * cam.z + W / 2, y = (p.y - (w.v.tall || 42) - 8 - cam.y) * cam.z + H / 2, at = Math.max(half, Math.min(W - half, x));
      b.style.left = at + "px"; b.style.top = Math.max(H * 0.11 + b.offsetHeight + 12, y - 12) + "px"; b.style.setProperty("--tail", Math.max(22 - half, Math.min(half - 46, x - at)) + "px");
    });
    return town.picture(false, 12, { pic: live, cam, t });
  };

  const picture = (p: HTMLCanvasElement, a: number, zoom: number, sx = 0, sy = 0) => {
    if (a <= 0.004) return;
    c.globalAlpha = a; const w = W * zoom, q = H * zoom; c.drawImage(p, (W - w) / 2 + sx, (H - q) / 2 + sy, w, q); c.globalAlpha = 1;
  };
  const clouds = (a: number, flash: number) => {
    const R = Math.max(W, H * 0.8);
    for (const p of puffs) {
      const x = (((p.x + p.v * t) % 1.2) - 0.1) * W, y = p.y * H - H * 0.04, r = p.r * R, g = c.createRadialGradient(x, y, 0, x, y, r), k = flash * 0.75;
      const rgb = [24 + 120 * k, 28 + 130 * k, 52 + 150 * k].map(Math.round).join(",");
      g.addColorStop(0, `rgba(${rgb},${0.8 * a})`); g.addColorStop(0.55, `rgba(${rgb},${0.42 * a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.save(); c.translate(0, y); c.scale(1, 0.55); c.translate(0, -y); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
    }
  };
  const pour = (dt: number, a: number) => { // three depths of slanting rain, and the splashes it makes
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = `rgba(205,222,255,${(0.2 + k * 0.14) * a})`; c.lineWidth = 0.9 + k * 0.6; c.beginPath();
      for (const d of drops) {
        if (Math.floor(d.z * 3) !== k) continue;
        const v = (1.1 + d.z * 0.9) * dt; d.y += v; d.x -= (v * 0.3 * H) / W;
        if (d.y > 1.05) { d.y = -0.08; d.x = Math.random() * 1.4; }
        const x = d.x * W, y = d.y * H, l = 16 + d.z * 26; c.moveTo(x, y); c.lineTo(x + l * 0.3, y - l);
      }
      c.stroke();
    }
    c.lineWidth = 1.3;
    for (const s of rings) {
      s.a += dt * 2.6; if (s.a > 1) { s.a = 0; s.x = Math.random(); s.y = 0.2 + Math.random() * 0.8; }
      c.strokeStyle = `rgba(220,233,255,${0.5 * (1 - s.a) * a})`; c.beginPath(); c.ellipse(s.x * W, s.y * H, 2 + s.a * 9, 1 + s.a * 4.5, 0, 0, 7); c.stroke();
    }
  };
  const sunbeams = (a: number) => {
    c.save(); c.globalCompositeOperation = "soft-light"; c.fillStyle = `rgba(255,214,140,${0.6 * a})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "screen";
    for (let i = 0; i < 4; i++) {
      const x = W * (0.02 + i * 0.2) + Math.sin(t * 0.5 + i * 2) * 14, w = W * (0.05 + (i % 2) * 0.05), g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, `rgba(255,240,190,${0.07 * a})`); g.addColorStop(1, "rgba(255,240,190,0)");
      c.fillStyle = g; // a few narrowing layers, for a soft edge
      for (let j = 0; j < 6; j++) { const q = (j / 6) * w * 0.5, b = q * 2.4; c.beginPath(); c.moveTo(x + q, 0); c.lineTo(x + w - q, 0); c.lineTo(x + w * 2.4 - b + H * 0.42, H); c.lineTo(x + b + H * 0.42, H); c.fill(); }
    }
    c.restore();
  };
  const say = (s: string) => { if (s === line) return; line = s; words.classList.remove("on"); setTimeout(() => { words.textContent = s; words.classList.add("on"); }, words.textContent ? 260 : 30); };

  const frame = (now: number) => {
    if (!el.isConnected) return;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; t += dt; // the first frame can be stamped just before we began
    const dpr = cv.width / W; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!done) say(t < BREAK ? (t > 0.5 ? "One night, a great storm came to WordTown…" : "") : t > BREAK + 1 && t < TALK - 0.4 ? "When the sky cleared, half the town was in pieces." : "");
    if (t >= STRIKES[struck] && !done) { forks = bolt(...hits[struck]); struck++; if (!still) thunder(struck === STRIKES.length ? 1 : 0.45 + struck * 0.1); }

    if (still) { // no flashes or falling rain: the two pictures, one fading into the other
      picture(dark, 1, 1); clouds(1 - ease(t - BREAK), 0); if (t >= BREAK) picture(chatter(dt), ease(t - BREAK), 1);
    } else if (t < BREAK) {
      const f = flashAt(t), since = t - (STRIKES[struck - 1] ?? -9), shake = Math.max(0, 1 - since / 0.45) * (struck === STRIKES.length ? 9 : 4);
      const z = 1.1 - 0.06 * ease(t / BREAK), sx = Math.sin(t * 71) * shake, sy = Math.cos(t * 83) * shake;
      picture(dark, 1, z, sx, sy); picture(lit, f * 0.9, z, sx, sy);
      clouds(1, f); if (since < 0.4) drawBolt(c, forks, since < 0.12 ? 1 : 1 - (since - 0.12) / 0.28);
      pour(dt, 1);
    } else {
      const k = t - BREAK;
      picture(chatter(dt), 1, 1);
      const gloom = 1 - ease(k / 3); // the last of the dark lifting
      c.fillStyle = `rgba(38,46,88,${0.5 * gloom})`; c.fillRect(0, 0, W, H);
      clouds(gloom, 0); if (gloom > 0.02) pour(dt, gloom * 0.7);
      sunbeams(ease((k - 1) / 2) * (1 - ease((k - 4) / 1.4)));
      c.fillStyle = `rgba(240,245,255,${0.85 * Math.max(0, 1 - k / 1.2)})`; c.fillRect(0, 0, W, H);
    }
    if (t >= BREAK && !done) { rain.fade(0, 2.5); hush(false, 4); }
    if (t >= END) finish();
    requestAnimationFrame(frame);
  };
  const finish = () => {
    if (done) return;
    done = true; rain.fade(0, 0.6); hush(false, 2);
    removeEventListener("keydown", key, true); removeEventListener("resize", paint);
    stage(true); el.classList.add("away"); arrive();
    setTimeout(() => el.remove(), still ? 250 : 950);
  };
  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.stopPropagation(); // the town behind shouldn't hear keys
    if (e.key === "Escape") finish();
    if (e.key === "Tab") { e.preventDefault(); skip.focus(); }
  };
  addEventListener("keydown", key, true); addEventListener("resize", paint);
  document.body.append(el); skip.focus({ preventScroll: true });
  hush(true, 0.8); if (S.settings.sound) rain.fade(0.5, 1.2);
  requestAnimationFrame(frame);
}
