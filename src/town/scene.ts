// The town view: draws the map every frame, walks the villagers about, and turns taps into
// "open this place" or "talk to this villager". Pan by dragging, zoom with the wheel or a pinch.
import { dayKey, hourOfDay, season } from "../core/date";
import { seeded } from "../core/rng";
import { reduced } from "../ui/dom";
import { drawWalker, VILLAGERS, type Villager } from "../people/villagers";
import { drawBuilding, drawDeco, drawGardenPlot, drawLot, type Look } from "./draw";
import { drawGround } from "./ground";
import { INK } from "./ink";
import { bridgeLift, drawBridge, drawCrop } from "./props";
import { RESTORES } from "../quests/restore";
import { QUESTS } from "../quests/story";
import { fromIso, iso, TH, TW } from "./iso";
import { CAFE, CAFE_SHUT, decos, STORY_SPOTS, HOMES, N, PLACES, setBridge, walkable, type Deco, type PlaceDef } from "./map";

export interface TownHooks {
  level: (placeId: string) => number;
  isOpen: (placeId: string) => boolean;
  lotLabel: (placeId: string) => string;
  bubble: (villagerId: string) => "story" | "daily" | null;
  /** has this been restored since the storm? */
  built: (id: string) => boolean;
  quest: (questId: string) => void; // tapped something a story quest will fix
  openPlace: (p: PlaceDef) => void;
  talk: (v: Villager) => void;
}

/** `fade` is only for the opening, where people come out of their doors */
export type Walker = { fade?: number; v: Villager; c: number; r: number; path: [number, number][]; wait: number; dir: number; step: number | null; home: [number, number] | null; range: number };

const NIGHT = (h: number) => (h < 5 ? 1 : h < 7.5 ? 1 - (h - 5) / 2.5 : h < 18 ? 0 : h < 21 ? (h - 18) / 3 : 1);

export class Town {
  cv: HTMLCanvasElement; c: CanvasRenderingContext2D;
  cam = { x: 0, y: 0, z: 1 };
  walkers: Walker[] = [];
  hover: string | null = null;
  running = false; t = 0; last = 0;
  particles: { x: number; y: number; vx: number; vy: number; s: number; a: number; k: string }[] = [];
  weather: "clear" | "rain" | "snow" | "petals" | "leaves";
  private glide: { x: number; y: number; z?: number } | null = null;
  private wide: number | null = null; // the zoom to go back to after a close-up
  private due: { at: number; f: () => void }[] = [];
  private pops = new Map<string, number>(); // restored things on their way in: id → when they appear (town time)
  private ptrs = new Map<number, { x: number; y: number }>();
  private posed: number | null = null; // the hour to draw instead of now, for picture()
  private drag: { x: number; y: number; cx: number; cy: number; moved: number; t: number; pinch?: number; z?: number } | null = null;

  constructor(cv: HTMLCanvasElement, public hooks: TownHooks) {
    this.cv = cv; this.c = cv.getContext("2d")!;
    const s = season(), r = seeded(dayKey(), "weather")();
    this.weather = s === "winter" ? (r < 0.6 ? "snow" : "clear") : r < 0.22 ? "rain" : s === "spring" ? "petals" : s === "autumn" ? "leaves" : "clear";
    this.spawn();
    this.bind();
    addEventListener("resize", () => this.resize());
    this.resize();
    this.cam = this.home();
  }
  /** the view the game opens on */
  home() { const p = iso(12.5, 12.5); return { x: p.x, y: p.y - 30, z: innerWidth < 600 ? 0.8 : Math.max(0.55, Math.min(1.25, Math.min(innerWidth / 1050, innerHeight / 640))) }; }
  /** forget everything from the last game: villagers back at their posts, nothing waiting to be shown */
  reset() { this.walkers = []; this.pops.clear(); this.due = []; this.glide = this.wide = this.hover = null; this.cam = this.home(); this.spawn(); }
  /** A picture of the town at a given hour, as it was before the storm or as the storm left it. Alone it is a still of the
      opening view with nobody about; `live` redraws the same canvas with the villagers, a camera and a running clock. */
  picture(whole: boolean, hour: number, live?: { pic: HTMLCanvasElement; cam: { x: number; y: number; z: number }; t: number }): HTMLCanvasElement {
    const { cv, c, cam, hooks, walkers, particles, hover, pops, t } = this, pic = live?.pic ?? document.createElement("canvas");
    if (pic.width !== cv.width || pic.height !== cv.height) { pic.width = cv.width; pic.height = cv.height; }
    Object.assign(this, { cv: pic, c: pic.getContext("2d")!, cam: live?.cam ?? this.home(), walkers: live ? walkers : [], t: live ? t + live.t : t, particles: [], hover: null, pops: new Map(), posed: hour,
      hooks: { ...hooks, level: () => 1, built: () => whole, isOpen: (id: string) => whole || hooks.isOpen(id), lotLabel: () => "Closed", bubble: () => null } });
    this.draw();
    Object.assign(this, { cv, c, cam, hooks, walkers, particles, hover, pops, t, posed: null });
    return pic;
  }

  private spawn() {
    const R = seeded(dayKey(), "walkers");
    setBridge(this.hooks.built("bridge"));
    for (const v of VILLAGERS) {
      const p = PLACES.find(p => p.id === v.place);
      // shopkeepers stand beside their door, not in front of their sign
      const home: [number, number] | null = v.spot ? v.spot : p ? (walkable(p.front[0] + 1, p.front[1]) && p.door === "left" ? [p.front[0] + 1, p.front[1]] : walkable(p.front[0], p.front[1] + 1) ? [p.front[0], p.front[1] + 1] : p.front) : null;
      let c: number, r: number;
      if (home) [c, r] = home;
      else { do { c = (R() * N) | 0; r = (R() * N) | 0; } while (c < 5 || !walkable(c, r)); } // nobody starts stranded across the river
      this.walkers.push({ v, c: c + 0.5, r: r + 0.5, path: [], wait: R() * 3, dir: 1, step: null, home, range: home ? 3 : 99 });
    }
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = innerWidth * dpr; this.cv.height = innerHeight * dpr;
    this.cv.style.width = innerWidth + "px"; this.cv.style.height = innerHeight + "px";
  }

  start() { if (this.running) return; this.running = true; this.last = performance.now(); requestAnimationFrame(n => this.frame(n)); }
  stop() { this.running = false; }

  private frame(now: number) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.update(dt); this.draw();
    requestAnimationFrame(n => this.frame(n));
  }

  /* -------- villagers -------- */
  route(from: [number, number], to: [number, number]): [number, number][] {
    const key = (c: number, r: number) => c * 64 + r, prev = new Map<number, number>(), q: [number, number][] = [from];
    prev.set(key(...from), -1);
    while (q.length) {
      const [c, r] = q.shift()!;
      if (c === to[0] && r === to[1]) break;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n: [number, number] = [c + a, r + b];
        if (!walkable(...n) || prev.has(key(...n))) continue;
        prev.set(key(...n), key(c, r)); q.push(n);
      }
    }
    if (!prev.has(key(...to))) return [];
    const out: [number, number][] = []; let k = key(...to);
    while (k !== -1) { out.unshift([Math.floor(k / 64), k % 64]); k = prev.get(k)!; }
    return out.slice(1);
  }

  private update(dt: number) {
    for (const d of this.due.filter(d => d.at <= this.t)) { this.due.splice(this.due.indexOf(d), 1); d.f(); }
    if (this.glide) { const k = 1 - Math.exp(-dt * 4), z = this.glide.z ?? this.cam.z; this.cam.z += (z - this.cam.z) * k; this.cam.x += (this.glide.x - this.cam.x) * k; this.cam.y += (this.glide.y - this.cam.y) * k; if (Math.hypot(this.glide.x - this.cam.x, this.glide.y - this.cam.y) < 1 && Math.abs(z - this.cam.z) < 0.004) this.glide = null; }
    for (const w of this.walkers) {
      if (!w.path.length) {
        w.step = null; w.wait -= dt;
        if (w.wait > 0) continue;
        const here: [number, number] = [Math.floor(w.c), Math.floor(w.r)];
        const R = Math.random;
        let goal: [number, number] | null = null;
        if (w.home && (R() < 0.45 || (here[0] !== w.home[0] || here[1] !== w.home[1]) && R() < 0.5)) goal = w.home;
        else for (let i = 0; i < 30 && !goal; i++) {
          const g: [number, number] = [here[0] + Math.round((R() - 0.5) * 2 * Math.min(w.range, 8)), here[1] + Math.round((R() - 0.5) * 2 * Math.min(w.range, 8))];
          if (walkable(...g)) goal = g;
        }
        if (goal) w.path = this.route(here, goal);
        w.wait = 2 + Math.random() * 5;
        continue;
      }
      const [tc, tr] = w.path[0], gx = tc + 0.5 - w.c, gy = tr + 0.5 - w.r, d = Math.hypot(gx, gy), sp = 1.25 * dt;
      if (d <= sp) { w.c = tc + 0.5; w.r = tr + 0.5; w.path.shift(); }
      else { w.c += (gx / d) * sp; w.r += (gy / d) * sp; }
      const sx = gx - gy; if (Math.abs(sx) > 0.01) w.dir = sx > 0 ? 1 : -1;
      w.step = (w.step ?? 0) + dt * 11;
    }
    // weather
    const W = innerWidth, H = innerHeight;
    const want = this.weather === "clear" ? (NIGHT(hourOfDay()) > 0.5 && season() === "summer" ? 30 : 0) : this.weather === "rain" ? 160 : this.weather === "snow" ? 110 : 28;
    while (this.particles.length < want) {
      const k = this.weather === "clear" ? "fly" : this.weather;
      this.particles.push({ x: Math.random() * W, y: k === "fly" ? Math.random() * H : -20 - Math.random() * H, vx: 0, vy: 0, s: 0.6 + Math.random() * 0.8, a: Math.random() * 6.28, k });
    }
    for (const p of this.particles) {
      p.a += dt;
      if (p.k === "rain") { p.vx = -60; p.vy = 520 * p.s; }
      else if (p.k === "snow") { p.vx = Math.sin(p.a) * 14; p.vy = 26 * p.s; }
      else if (p.k === "fly") { p.vx = Math.sin(p.a * 0.9) * 12; p.vy = Math.cos(p.a * 0.7) * 10; }
      else { p.vx = 30 + Math.sin(p.a * 1.3) * 25; p.vy = 34 * p.s; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > H + 20 || p.x < -30 || p.x > W + 30) { p.y = -10; p.x = Math.random() * (W + 200) - 100; }
    }
  }

  /* -------- drawing -------- */
  look(): Look { return { season: season(), night: NIGHT(this.posed ?? hourOfDay()), t: this.t }; }

  private draw() {
    const c = this.c, dpr = this.cv.width / innerWidth, W = innerWidth, H = innerHeight, L = this.look(), h = this.posed ?? hourOfDay();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the sea and sky behind the island
    const g = c.createLinearGradient(0, 0, 0, H);
    const dusk = h >= 16.5 && h < 20 ? 1 - Math.abs(h - 18.5) / 1.8 : h >= 5 && h < 8 ? 1 - Math.abs(h - 6.5) / 1.5 : 0;
    g.addColorStop(0, dusk > 0.2 ? "#ffc9a8" : "#8fdcff"); g.addColorStop(0.5, "#45b4f2"); g.addColorStop(1, "#1f8fe0");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.setTransform(dpr * this.cam.z, 0, 0, dpr * this.cam.z, dpr * (W / 2 - this.cam.x * this.cam.z), dpr * (H / 2 - this.cam.y * this.cam.z));
    this.waves(c, L);
    drawGround(c, L.season, this.t);
    const bridge = this.shown("bridge");
    this.popped("bridge", iso(4, 12.5), () => drawBridge(c, bridge, "deck"));

    type Item = { d: number; f: () => void };
    const items: Item[] = [];
    for (const p of [...PLACES, ...HOMES]) {
      const open = !PLACES.includes(p) || this.hooks.isOpen(p.id), hv = this.hover === p.id;
      items.push({
        d: p.c + p.w + p.r + p.d - 1 - (p.kind === "plot" ? p.w + p.d - 1 : 0),
        f: () => p.kind === "plot" ? (open ? drawGardenPlot(c, p, hv) : drawLot(c, p, this.hooks.lotLabel(p.id), L, hv))
          : open ? drawBuilding(c, p, this.hooks.level(p.id), L, hv) : drawLot(c, p, this.hooks.lotLabel(p.id), L, hv),
      });
    }
    for (const d of decos) items.push({ d: d.c + d.r + (d.kind === "flowers" ? 0 : 1), f: () => drawDeco(c, d, L) });
    for (const R of RESTORES) for (const [x, y] of R.spots) {
      const here = this.shown(R.id), d: Deco = { kind: here ? R.kind : "debris", c: x, r: y, seed: x * 31 + y };
      items.push({ d: x + y + (R.kind === "arch" ? 1.5 : 1), f: () => this.popped(R.id, iso(x + 0.5, y + 0.5), () => drawDeco(c, d, L)) });
    }
    items.push({ d: 17.9, f: () => { if (bridge) this.popped("bridge", iso(4, 12.5), () => drawBridge(c, true, "rail")); else if (this.posed == null) { const q = iso(4, 12.5); this.bubble(c, q.x, q.y - 34 + Math.sin(this.t * 3) * 2, "story"); } } });
    for (const x of STORY_SPOTS) { const here = this.shown(x.id), m = iso(QUESTS.find(q => q.id === x.id)!.spot[0], QUESTS.find(q => q.id === x.id)!.spot[1]);
      for (const [cc, r] of x.spots) { const d: Deco = { kind: here ? x.kind : x.before, c: cc, r, seed: cc * 31 + r }; items.push({ d: cc + r + (x.id === "crop" ? 0.3 : 1), f: () => (here && x.id === "crop" ? drawCrop(c, d, this.t, this.t - (this.pops.get("crop") ?? -99)) : this.popped(x.id, m, () => drawDeco(c, d, L))) }); } }
    { const here = this.shown("cafe"), p = here ? CAFE : CAFE_SHUT; items.push({ d: p.c + p.w + p.r + p.d - 1, f: () => this.popped("cafe", iso(16, 7), () => drawBuilding(c, p, 1, L, this.hover === "q:cafe")) }); }
    for (const w of this.walkers) if (this.around(w)) items.push({
      d: w.c + w.r + 0.2,
      f: () => {
        if (w.fade === 0) return;
        const p = iso(w.c, w.r); p.y -= bridgeLift(w.c, w.r); c.globalAlpha = w.fade ?? 1;
        const b = this.hooks.bubble(w.v.id);
        if (b) this.glow(c, p.x, p.y, (w.v.tall || 42), b);
        drawWalker(c, w.v, p.x, p.y, w.dir, w.step, this.t);
        if (b) this.bubble(c, p.x, p.y - (w.v.tall || 42) - 14 + Math.sin(this.t * 3) * 2, b);
        c.globalAlpha = 1;
        if (this.hover === "v:" + w.v.id) this.nameTag(c, p.x, p.y + 14, w.v.name);
      },
    });
    items.sort((a, b) => a.d - b.d).forEach(i => i.f());
    // the hovered place's name
    const qh = QUESTS.find(q => "q:" + q.id === this.hover);
    if (qh) { const q = iso(...qh.spot); this.nameTag(c, q.x, q.y + 30, qh.name); }
    const hp = PLACES.find(p => p.id === this.hover);
    if (hp) { const q = iso(hp.c + hp.w / 2, hp.r + hp.d / 2); this.nameTag(c, q.x, q.y - hp.h - hp.style.roofH - 22, this.hooks.isOpen(hp.id) ? hp.name : `${hp.name} · ${this.hooks.lotLabel(hp.id)}`); }

    // time of day
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (L.night > 0.01) { c.globalCompositeOperation = "multiply"; c.fillStyle = `rgba(60,64,140,${0.55 * L.night})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
    if (dusk > 0.05) { c.globalCompositeOperation = "soft-light"; c.fillStyle = `rgba(255,150,90,${0.45 * dusk})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
    // weather
    for (const p of this.particles) {
      if (p.k === "rain") { c.strokeStyle = "rgba(220,235,255,.55)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 3, p.y + 12); c.stroke(); }
      else if (p.k === "snow") { c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(p.x, p.y, 1.5 + p.s * 1.6, 0, 7); c.fill(); }
      else if (p.k === "fly") { const a = 0.5 + 0.5 * Math.sin(p.a * 3); c.fillStyle = `rgba(255,240,140,${a})`; c.beginPath(); c.arc(p.x, p.y, 2, 0, 7); c.fill(); }
      else {
        c.save(); c.translate(p.x, p.y); c.rotate(p.a * 2);
        c.fillStyle = p.k === "petals" ? "#ffc2d3" : ["#e8923a", "#d96e2c", "#f2b84b"][(p.s * 10 | 0) % 3];
        c.beginPath(); c.ellipse(0, 0, 4 * p.s + 1, 2.2 * p.s + 0.6, 0, 0, 7); c.fill(); c.restore();
      }
    }
  }

  /** restored, and (if it is new) already revealed? */
  private shown(id: string) { return this.hooks.built(id) && !((this.pops.get(id) ?? 0) > this.t); }
  /** a rumble just before something is restored, then a big squash-and-stretch bounce and a ring of sparkles */
  private popped(id: string, p: { x: number; y: number }, f: () => void) {
    const t0 = this.pops.get(id), k = t0 == null ? 9 : this.t - t0, c = this.c;
    if (reduced.matches || k < -0.5 || k > 1.8) return f();
    if (k < 0) { c.save(); c.translate(Math.sin(k * 70) * 2.2 * (k + 0.5) * 2, 0); f(); c.restore(); return; }
    const s = Math.exp(-k * 3.4) * Math.cos(k * 13);
    c.save(); c.translate(p.x, p.y); c.scale(1 + s * 0.45, 1 - s); c.translate(-p.x, -p.y); f(); c.restore();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283, q = 16 + k * 46, x = p.x + Math.cos(a) * q, y = p.y - 16 + Math.sin(a) * q * 0.7, z = 6 * Math.max(0, 1 - k / 1.6);
      c.fillStyle = i & 1 ? "#fff" : "#ffd84d"; c.beginPath(); c.moveTo(x, y - z); c.quadraticCurveTo(x, y, x + z, y); c.quadraticCurveTo(x, y, x, y + z); c.quadraticCurveTo(x, y, x - z, y); c.quadraticCurveTo(x, y, x, y - z); c.fill();
    }
  }
  /** run something later, on the town's own clock: it waits if the player goes indoors */
  later(after: number, f: () => void) { this.due.push({ at: this.t + after, f }); }
  /** back to the view from before the close-up, unless the player has moved the camera since */
  settle() { if (this.wide != null) this.glide = { x: this.cam.x, y: this.cam.y, z: this.wide }; this.wide = null; }
  /** where a quest or repair is on the screen */
  onScreen(id: string) { const p = this.spotOf(id); return { x: (p.x - this.cam.x) * this.cam.z + innerWidth / 2, y: (p.y - 14 - this.cam.y) * this.cam.z + innerHeight / 2 }; }
  private spotOf(id: string) { return iso(...(QUESTS.find(q => q.id === id)?.spot ?? RESTORES.find(r => r.id === id)!.spots[0])); }
  /** Show off something just restored: glide over and zoom in, then pop it in. Returns seconds until it appears. */
  reveal(id: string, after = 0): number {
    const at = after + 1.5, spot = this.spotOf(id);
    this.pops.set(id, this.t + at);
    this.later(after, () => { this.wide ??= this.cam.z; this.glide = { x: spot.x, y: spot.y - 20, z: reduced.matches ? this.cam.z : Math.max(this.cam.z, Math.min(2.2, Math.max(1.7, this.wide * 1.65))) }; });
    if (id === "bridge") setBridge(true);
    return at;
  }

  /** where lamplight shows in the opening view: the front walls and the street lanterns */
  lights() {
    const v = this.home(), on = (p: { x: number; y: number }, up: number, r: number) => ({ x: (p.x - v.x) * v.z + innerWidth / 2, y: (p.y - up - v.y) * v.z + innerHeight / 2, r: r * v.z });
    return [...[...PLACES.filter(p => p.kind !== "plot"), ...HOMES, CAFE].flatMap(p => [on(iso(p.c + p.w / 2, p.r + p.d), p.h * 0.4, 46), on(iso(p.c + p.w, p.r + p.d / 2), p.h * 0.4, 46)]),
      ...RESTORES.find(r => r.id === "lanterns")!.spots.map(([x, y]) => on(iso(x + 0.5, y + 0.5), 38, 30))];
  }

  private waves(c: CanvasRenderingContext2D, L: Look) {
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < 40; i++) {
      const a = iso(-6 + ((i * 7) % 36), -6 + ((i * 13) % 36));
      const inside = fromIso(a.x, a.y); if (inside.c > -1 && inside.r > -1 && inside.c < N + 1 && inside.r < N + 1) continue;
      const s = Math.sin(L.t + i) * 6;
      c.beginPath(); c.moveTo(a.x - 12 + s, a.y); c.quadraticCurveTo(a.x + s, a.y - 5, a.x + 12 + s, a.y); c.stroke();
    }
  }

  /** Biscuit is missing until his house is rebuilt */
  private around(w: Walker) { return w.v.id !== "biscuit" || this.shown("doghouse"); }
  /** a villager with a puzzle lights up: gold for the story, pink for today's quests */
  private glow(c: CanvasRenderingContext2D, x: number, y: number, tall: number, kind: "story" | "daily") {
    const rgb = kind === "story" ? "255,205,40" : "255,90,150", k = 0.75 + 0.25 * Math.sin(this.t * 3.2);
    const beam = c.createLinearGradient(0, y, 0, y - tall - 26); beam.addColorStop(0, `rgba(${rgb},${0.6 * k})`); beam.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = beam; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x - 27, y - tall - 26); c.lineTo(x + 27, y - tall - 26); c.lineTo(x + 17, y); c.ellipse(x, y, 17, 8, 0, 0, Math.PI); c.fill();
    c.strokeStyle = `rgba(${rgb},${k})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 18 + 2 * k, 8.5 + k, 0, 0, 7); c.stroke();
  }
  private bubble(c: CanvasRenderingContext2D, x: number, y: number, kind: "story" | "daily") {
    const col = kind === "story" ? "#f0a010" : "#e8407e";
    c.fillStyle = INK; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, y + 10); c.lineTo(x, y + 20); c.lineTo(x + 6, y + 10); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 11.3, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(x - 4, y + 9); c.lineTo(x, y + 16.5); c.lineTo(x + 4, y + 9); c.fill(); c.beginPath(); c.arc(x, y, 9.4, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.roundRect(x - 1.8, y - 6.5, 3.6, 8, 1.8); c.fill(); c.beginPath(); c.arc(x, y + 4.6, 2, 0, 7); c.fill();
  }

  private nameTag(c: CanvasRenderingContext2D, x: number, y: number, s: string) {
    c.font = "800 12px Nunito, system-ui"; const w = c.measureText(s).width + 16;
    c.fillStyle = "rgba(255,250,240,.95)"; c.strokeStyle = "#8a5a3b"; c.lineWidth = 2;
    c.beginPath(); c.roundRect(x - w / 2, y - 10, w, 20, 10); c.fill(); c.stroke();
    c.fillStyle = "#5a3a22"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y + 0.5);
  }

  /* -------- input -------- */
  private world(sx: number, sy: number) {
    return { x: (sx - innerWidth / 2) / this.cam.z + this.cam.x, y: (sy - innerHeight / 2) / this.cam.z + this.cam.y };
  }

  /** go and find a villager */
  find(id: string) { const w = this.walkers.find(w => w.v.id === id); if (!w) return; const p = iso(w.c, w.r); w.path = w.path.slice(0, 1); w.wait = 8; this.glide = { x: p.x, y: p.y + 40 }; }

  hit(sx: number, sy: number): { place?: PlaceDef; villager?: Villager; quest?: string } | null {
    const p = this.world(sx, sy);
    let best: Walker | null = null, bd = 1e9;
    for (const w of this.walkers) {
      if (!this.around(w)) continue;
      const q = iso(w.c, w.r), dx = p.x - q.x, dy = p.y - (q.y - 18 - bridgeLift(w.c, w.r)), d = dx * dx + dy * dy;
      if (Math.abs(dx) < 14 && dy > 18 - (w.v.tall || 40) && dy < 20 && d < bd) { bd = d; best = w; }
    }
    if (best) return { villager: best.v };
    const bq = iso(4, 12.5); if (!this.hooks.built("bridge") && Math.abs(p.x - bq.x) < 46 && p.y > bq.y - 48 && p.y < bq.y + 26) return { quest: "bridge" };
    for (const [id, w, top, bot] of [["crop", 84, 44, 46], ["doghouse", 34, 48, 24], ["cafe", 46, 84, 20]] as const) { const q = iso(...QUESTS.find(x => x.id === id)!.spot); if (Math.abs(p.x - q.x) < w && p.y > q.y - top && p.y < q.y + bot) return { quest: id }; }
    const hits = PLACES.filter(pl => {
      const L = iso(pl.c, pl.r + pl.d), R = iso(pl.c + pl.w, pl.r), T = iso(pl.c, pl.r), B = iso(pl.c + pl.w, pl.r + pl.d);
      const top = T.y - pl.h - pl.style.roofH - 10;
      return p.x > L.x && p.x < R.x && p.y > top && p.y < B.y;
    }).sort((a, b) => b.c + b.r - (a.c + a.r));
    return hits[0] ? { place: hits[0] } : null;
  }

  private bind() {
    const cv = this.cv;
    cv.addEventListener("pointerdown", e => {
      cv.setPointerCapture(e.pointerId); this.glide = null; this.wide = null;
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptrs.size === 1) this.drag = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: 0, t: performance.now() };
      else if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()];
        this.drag = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, cx: this.cam.x, cy: this.cam.y, moved: 99, t: 0, pinch: Math.hypot(a.x - b.x, a.y - b.y), z: this.cam.z };
      }
    });
    cv.addEventListener("pointermove", e => {
      if (!this.ptrs.has(e.pointerId)) {
        const h = this.hit(e.clientX, e.clientY);
        this.hover = h?.place?.id ?? (h?.villager ? "v:" + h.villager.id : h?.quest ? "q:" + h.quest : null);
        cv.style.cursor = this.hover ? "pointer" : "grab";
        return;
      }
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const d = this.drag; if (!d) return;
      if (d.pinch && this.ptrs.size >= 2) {
        const [a, b] = [...this.ptrs.values()];
        this.zoomTo(d.z! * Math.hypot(a.x - b.x, a.y - b.y) / d.pinch);
        return;
      }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.moved = Math.max(d.moved, Math.hypot(dx, dy));
      if (d.moved > 6) { this.cam.x = d.cx - dx / this.cam.z; this.cam.y = d.cy - dy / this.cam.z; this.clampCam(); cv.style.cursor = "grabbing"; }
    });
    const end = (e: PointerEvent) => {
      const d = this.drag;
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size) return;
      this.drag = null; cv.style.cursor = "grab";
      if (d && d.moved <= 6 && performance.now() - d.t < 600) {
        const h = this.hit(e.clientX, e.clientY);
        if (h?.villager) this.hooks.talk(h.villager);
        else if (h?.quest) this.hooks.quest(h.quest);
        else if (h?.place) this.hooks.openPlace(h.place);
      }
    };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", e => { this.ptrs.delete(e.pointerId); this.drag = null; });
    cv.addEventListener("wheel", e => { e.preventDefault(); this.glide = null; this.wide = null; this.zoomTo(this.cam.z * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  }

  zoomTo(z: number) { this.cam.z = Math.max(0.5, Math.min(2.4, z)); this.clampCam(); }
  private clampCam() {
    const a = iso(0, N), b = iso(N, 0), top = iso(0, 0).y - 80, bot = iso(N, N).y + 40;
    this.cam.x = Math.max(a.x, Math.min(b.x, this.cam.x)); this.cam.y = Math.max(top, Math.min(bot, this.cam.y));
  }
  /** glide the camera to a tile */
  focus(c: number, r: number) { const p = iso(c, r); this.cam.x = p.x; this.cam.y = p.y; }
}

export { TW, TH };
