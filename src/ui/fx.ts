// Confetti, stars and flying coins, on one see-through canvas above everything. It only runs while something is in the air.
import { reduced } from "./dom";
const COLORS = ["#ff5d8f", "#ffc928", "#4fb53a", "#2f9bee", "#a05cf0", "#ff8a2b", "#fff"];
interface Bit { kind: "paper" | "star" | "coin"; x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; col: string; age: number; life: number; wait: number; from?: [number, number]; to?: () => Element | null; land?: () => void }
const FLY = 0.7, HANG = 0.75; // a coin pops up for HANG seconds, then takes FLY seconds to reach the wallet
let cv: HTMLCanvasElement | null = null, bits: Bit[] = [], raf = 0, last = 0;

function start() {
  if (!cv) { cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70"; document.body.append(cv); }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}
/** a shower from one point on the screen */
export function burst(x: number, y: number, { paper = 90, stars = 16, power = 1, colors = COLORS } = {}) {
  if (reduced.matches) return;
  for (let i = 0; i < paper + stars; i++) {
    const star = i >= paper, up = -Math.PI / 2 + (Math.random() - 0.5) * (star ? 6.28 : 2.6), v = (star ? 420 + Math.random() * 260 : 330 + Math.random() * 520) * power * (0.6 + Math.random() * 0.6);
    bits.push({ kind: star ? "star" : "paper", x, y, vx: Math.cos(up) * v, vy: Math.sin(up) * v, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 12, s: star ? 9 + Math.random() * 11 : 5 + Math.random() * 5, col: star ? "#ffd84d" : colors[(Math.random() * colors.length) | 0], age: 0, life: star ? 1.1 + Math.random() * 0.5 : 1.9 + Math.random() * 1.1, wait: 0 });
  }
  start();
}
/** coins pop out of a point, then stream to an element; `land` gets each coin's share of the amount */
export function flyCoins(x: number, y: number, amount: number, to: () => Element | null, land: (n: number) => void) {
  if (amount <= 0) return;
  if (reduced.matches) return land(amount);
  const n = Math.min(14, Math.max(4, Math.ceil(amount / 8)), amount);
  for (let i = 0; i < n; i++) {
    const share = Math.floor((amount * (i + 1)) / n) - Math.floor((amount * i) / n), a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 260 + Math.random() * 200;
    bits.push({ kind: "coin", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * 6.28, va: 9, s: 14, col: "", age: 0, life: 9, wait: i * 0.06, to, land: () => land(share) });
  }
  start();
}
function tick(now: number) {
  const dt = Math.min(0.04, (now - last) / 1000), c = cv!.getContext("2d")!, dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  last = now;
  if (cv!.width !== Math.round(W * dpr) || cv!.height !== Math.round(H * dpr)) { cv!.width = Math.round(W * dpr); cv!.height = Math.round(H * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  bits = bits.filter(b => {
    if (b.wait > 0) { b.wait -= dt; return true; }
    b.age += dt; b.a += b.va * dt;
    if (b.kind === "coin" && b.age > HANG) {
      b.from ||= [b.x, b.y];
      const r = b.to!()?.getBoundingClientRect(), k = Math.min(1, (b.age - HANG) / FLY), e = k * k * (3 - 2 * k), tx = r ? r.left + 18 : W - 60, ty = r ? r.top + r.height / 2 : 24;
      const mx = (b.from[0] + tx) / 2 + 70, my = Math.min(b.from[1], ty) + 20; // a curved path
      b.x = (1 - e) ** 2 * b.from[0] + 2 * e * (1 - e) * mx + e * e * tx; b.y = (1 - e) ** 2 * b.from[1] + 2 * e * (1 - e) * my + e * e * ty;
      if (k >= 1) { b.land!(); return false; }
    } else {
      b.vy += (b.kind === "paper" ? 620 : b.kind === "coin" ? 900 : 120) * dt;
      const drag = Math.exp(-dt * (b.kind === "coin" ? 0.8 : 1.7)); b.vx *= drag; b.vy *= drag;
      b.x += b.vx * dt + (b.kind === "paper" ? Math.sin(b.a) * 30 * dt : 0); b.y += b.vy * dt;
    }
    if (b.age > b.life || b.y > H + 30) return false;
    const fade = b.kind === "coin" ? 1 : Math.min(1, (b.life - b.age) / 0.4);
    c.save(); c.globalAlpha = fade; c.translate(b.x, b.y);
    if (b.kind === "paper") { c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillStyle = b.col; c.fillRect(-b.s, -b.s * 0.6, b.s * 2, b.s * 1.2); }
    else if (b.kind === "star") {
      c.rotate(b.a * 0.3); const s = b.s * Math.min(1, b.age * 7); c.beginPath();
      for (let i = 0; i < 10; i++) { const r = i & 1 ? s * 0.48 : s, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); c.lineJoin = "round"; c.strokeStyle = "#8a4a10"; c.lineWidth = 3; c.stroke(); c.fillStyle = b.col; c.fill();
    } else {
      c.scale(Math.max(0.18, Math.abs(Math.cos(b.a))), 1);
      for (const [r, f] of [[b.s, "#7a4208"], [b.s - 2, "#ffc928"], [b.s - 5, "#f09a14"], [b.s - 7, "#ffe07a"]] as const) { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
    }
    c.restore(); return true;
  });
  raf = bits.length ? requestAnimationFrame(tick) : 0;
}
