// Brings the painted title picture to life without redrawing it: one shader bends small parts of the painting
// (tilting heads, closing eyes, a flag), runs the river and makes the light around the logo shimmer.
// All positions are pixels in title.jpg (1671×941). title-mask.png marks the river (red), sky (green), letter tiles (blue).
// Without WebGL2, or with reduced motion, the still picture underneath simply shows.
import { reduced } from "../ui/dom";
const W = 1671, H = 941;

/** A part that turns about a pivot: everything within `r` of the line a→b moves, fading out over `soft`. */
interface Joint { pivot: [number, number]; a: [number, number]; b: [number, number]; r: number; soft: number; turn: (t: number) => number }
const JOINTS: Joint[] = [
  { pivot: [178, 462], a: [172, 420], b: [180, 430], r: 30, soft: 12, turn: t => Math.sin(t * 2.5) * 0.035 },
  { pivot: [1250, 552], a: [1230, 480], b: [1270, 480], r: 58, soft: 34, turn: t => Math.sin(t * 1.1 + 1) * 0.022 },
  { pivot: [512, 540], a: [480, 492], b: [520, 492], r: 52, soft: 30, turn: t => Math.sin(t * 1.25) * 0.024 },
  { pivot: [384, 712], a: [360, 665], b: [395, 665], r: 50, soft: 22, turn: t => Math.sin(t * 1.9) * 0.045 },
];
// eyes: centre x, y, half-width, half-height; they shut together in pairs
const EYES = [[510, 498, 11.5, 11.5], [535.5, 492, 6.5, 10], [1227, 493.5, 7.5, 10], [1253, 498.5, 10, 10.5]];
const blink = (t: number, every: number, at: number) => { const shut = (x: number) => Math.max(0, 1 - Math.abs(x - 0.09) / 0.09), k = (((t - at) % every) + every) % every; return Math.max(shut(k), shut(k - 0.3) * (Math.floor((t - at) / every) % 3 === 0 ? 1 : 0)); }; // now and then, twice

const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0, 1); }`;
const FRAG = `#version 300 es
precision highp float;
#define N ${JOINTS.length}
in vec2 uv; out vec4 o;
uniform sampler2D art, mask; uniform float t;
uniform vec4 seg[N]; uniform vec4 piv[N]; uniform float ang[N]; uniform vec4 eye[4]; uniform vec2 lid;
const vec2 S = vec2(${W}., ${H}.);
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float spot(vec2 p, vec2 c, vec2 r){ return 1. - smoothstep(.55, 1., length((p - c) / r)); }
// standing people breathe: stretched a little from the feet up
vec2 breathe(vec2 p, vec2 c, vec2 r, float foot, float k){ float w = spot(p, c, r); p.y += (foot - p.y) * k * w; return p; }
vec3 at(vec2 p){ return texture(art, p / S).rgb; }
float wet(vec2 p){ return texture(mask, p / S).r; }
void main(){
  vec2 p = uv * S, q = p;
  q = breathe(q, vec2(510, 620), vec2(150, 235), 785., .0055 * sin(t * 1.9));
  q = breathe(q, vec2(1245, 645), vec2(165, 265), 842., .005 * sin(t * 1.7 + 1.));
  q = breathe(q, vec2(370, 725), vec2(110, 150), 832., .011 * sin(t * 2.6 + 2.));
  for (int i = 0; i < N; i++) {
    vec2 a = seg[i].xy, b = seg[i].zw, d = b - a; float r = piv[i].z, soft = piv[i].w;
    vec2 n = q - a; float dist = length(n - d * clamp(dot(n, d) / dot(d, d), 0., 1.));
    if (dist > r + soft) continue;
    vec2 v = q - piv[i].xy; float w = (1. - smoothstep(r, r + soft, dist)) * smoothstep(0., 26., length(v));
    float g = -ang[i] * w, c = cos(g), s = sin(g);
    q = piv[i].xy + vec2(c * v.x - s * v.y, s * v.x + c * v.y);
  }
  vec2 head = q; // where this bit of face was painted, before the breeze below
  // the flag, the blueprint and the leaves in the breeze
  float f = spot(p, vec2(924, 55), vec2(52, 38)) * clamp((p.x - 896.) / 50., 0., 1.); q.y += f * 3.6 * sin(p.x * .13 - t * 6.5);
  f = spot(p, vec2(590, 596), vec2(92, 66)) * clamp((p.x - 540.) / 90., 0., 1.); q.y += f * 2.6 * sin(p.x * .06 - t * 3.2);
  f = spot(p, vec2(230, 50), vec2(300, 190)) + spot(p, vec2(130, 820), vec2(230, 200)) + spot(p, vec2(1560, 830), vec2(260, 140)) + spot(p, vec2(30, 520), vec2(90, 150)) + spot(p, vec2(1600, 215), vec2(110, 90));
  f += spot(p, vec2(440, 190), vec2(150, 110)) * .7 + spot(p, vec2(1235, 190), vec2(150, 110)) * .7;
  q += f * vec2(sin(t * 1.5 + p.y * .022 + p.x * .009), .55 * sin(t * 1.9 + p.x * .026)) * 2.3;
  vec3 col = at(q);
  for (int i = 0; i < 4; i++) { // a lid in the face's own skin colour slides down over the eye, with a lash line along its edge
    float k = i < 2 ? lid.x : lid.y; if (k < .01) continue;
    vec2 d = (head - eye[i].xy) / eye[i].zw; float r = length(d); if (r > 1.3) continue;
    float edge = mix(-1.1, .42, k) + .3 * k * (1. - d.x * d.x), y = (d.y - edge) * eye[i].w;
    vec3 skin = i < 2 ? vec3(.99, .845, .61) : vec3(.985, .73, .48);
    col = mix(col, skin, (1. - smoothstep(.86, 1.08, r)) * mix(1. - smoothstep(-.8, .4, y), 1., smoothstep(.8, 1., k)));
    col = mix(col, vec3(.2, .09, .06), (1. - smoothstep(.9, 1.7, abs(y))) * (1. - smoothstep(.86, 1., abs(d.x))) * smoothstep(0., .2, k));
  }

  vec3 m = texture(mask, p / S).rgb;
  if (m.r > .01) { // the river: the painting drifts downstream in two overlapping loops, with ripples and glints on top
    float right = smoothstep(900., 1080., p.x), low = smoothstep(600., 690., p.y);
    vec2 dir = normalize(mix(vec2(.05, 1.), mix(vec2(-.35, .45), vec2(1., .2), right * .6 + .4), low));
    vec2 rip = vec2(sin(p.y * .16 + t * 2.4), sin(p.x * .09 - t * 2.) ) * 1.5;
    vec3 sum = vec3(0); float tot = 0.;
    for (int i = 0; i < 2; i++) {
      float ph = fract(t * .42 + float(i) * .5), w = 1. - abs(ph * 2. - 1.);
      vec2 s = p + rip - dir * (ph - .5) * 34.; w *= .001 + smoothstep(.5, 1., wet(s)); // never drag rock or wood into the water
      sum += at(s) * w; tot += w;
    }
    vec3 run = tot > .004 ? sum / tot : col;
    // foam streaks: falling under the bridge, then sliding along the river below it
    vec2 u = vec2(p.x + p.y * .2, p.y - p.x * .16);
    float fall = noise(vec2(p.y * .026 - t * 1.7, p.x * .17)) * .65 + noise(vec2(p.y * .06 - t * 2.6, p.x * .3)) * .35;
    float run1 = noise(vec2(u.x * .016 - t * 1.1, u.y * .2)) * .65 + noise(vec2(u.x * .04 - t * 1.8, u.y * .34 + 9.)) * .35;
    float a = mix(fall, run1, low);
    run = mix(run, vec3(.9, .99, 1.), smoothstep(.69, .76, a) * .7);
    run += smoothstep(.86, .97, noise(p * .11 + vec2(-t * 1.1, t * .6))) * .3;
    col = mix(col, run, m.r);
  }
  // the aura: rays turning slowly behind the logo, a glow that breathes, and a ring of light that travels outward
  vec2 c = p - vec2(838, 215); float far = length(c * vec2(.62, 1.15)), an = atan(c.y, c.x);
  float ray = sin(an * 14. + t * .55) * .5 + sin(an * 23. - t * .8) * .5;
  float halo = exp(-max(0., far - 235.) / 95.), ring = exp(-pow((far - 210. - mod(t * 95., 560.)) / 34., 2.)) * (1. - mod(t * 95., 560.) / 560.);
  float fade = 1. - smoothstep(260., 560., far);
  col += m.g * vec3(1., .95, .68) * (smoothstep(-.1, .9, ray) * .26 * fade + halo * (.07 + .13 * sin(t * 2.1)) + ring * .22);
  // now and then a shine runs across the letters
  float sh = (p.x + p.y * .6) - 480. - mod(t, 5.5) * 1150.;
  col += m.b * vec3(1., .97, .8) * (exp(-sh * sh / 900.) * .5 + exp(-pow(sh + 62., 2.) / 120.) * .35);
  // twinkles around the logo
  for (int i = 0; i < 9; i++) {
    float k = float(i), z = t * .55 + k * .37, life = fract(z), r1 = hash(vec2(k, floor(z))), r2 = hash(vec2(floor(z), k + 7.));
    float th = r1 * 6.283; vec2 s = vec2(838, 225) + vec2(cos(th) * 525., sin(th) * 190.) * (.94 + r2 * .2);
    vec2 d = abs(p - s); float big = sin(life * 3.1416) * (12. + r2 * 12.);
    if (d.x + d.y < 60.) { float st = exp(-(d.x * d.y) / (big * .5 + .01)) * smoothstep(big + 1., big * .2, max(d.x, d.y)); col = mix(col, vec3(1., 1., .9), clamp(st * 1.3, 0., 1.) * step(1., big)); }
  }
  o = vec4(col, 1);
}`;

/** Lays a living copy over the still title picture. It stops by itself when the menu goes away. */
export async function enliven(still: HTMLImageElement, maskUrl: string) {
  if (reduced.matches) return;
  const mask = new Image(); mask.src = maskUrl;
  try { await Promise.all([still.decode(), mask.decode()]); } catch { return; }
  if (!still.isConnected) return;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; cv.className = "menuArt"; cv.setAttribute("aria-hidden", "true");
  const g = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!g) return;
  const prog = g.createProgram()!;
  for (const [kind, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s); }
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) { if (import.meta.env.DEV) console.error("title shader:", g.getProgramInfoLog(prog), ...g.getAttachedShaders(prog)!.map(s => g.getShaderInfoLog(s))); return; }
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(prog, "a"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  for (const [i, im] of [still, mask].entries()) {
    g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  const U = (n: string) => g.getUniformLocation(prog, n);
  g.uniform1i(U("art"), 0); g.uniform1i(U("mask"), 1);
  g.uniform4fv(U("seg"), JOINTS.flatMap(j => [...j.a, ...j.b])); g.uniform4fv(U("piv"), JOINTS.flatMap(j => [...j.pivot, j.r, j.soft])); g.uniform4fv(U("eye"), EYES.flat());
  const uT = U("t"), uAng = U("ang"), uLid = U("lid"), t0 = performance.now();
  const frame = (now: number) => {
    if (!cv.isConnected) { g.getExtension("WEBGL_lose_context")?.loseContext(); return; }
    const t = Math.max(0, now - t0) / 1000;
    g.uniform1f(uT, t); g.uniform1fv(uAng, JOINTS.map(j => j.turn(t))); g.uniform2f(uLid, blink(t, 3.7, 1.4), blink(t, 4.6, 2.2));
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  };
  cv.addEventListener("webglcontextlost", () => cv.remove());
  still.after(cv); frame(t0);
}
