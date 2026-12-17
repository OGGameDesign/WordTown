// The townsfolk, and how each is drawn. One drawing serves both the little figure on the map and the big
// portrait in a shop (drawVillager at any scale).
export type Species = "hedgehog" | "rabbit" | "bear" | "owl" | "cat" | "frog" | "duck" | "dog" | "human";
import { inked } from "../town/ink";

export interface Villager {
  id: string;
  name: string;
  species: Species;
  fur: string; belly: string; accent: string;
  hat?: "top" | "chef" | "flowers" | "beret" | "leaf" | "bow" | "bandana" | "cap";
  hair?: string;
  /** painted art in public/art/cast: a walking figure (its height on the map, where its feet are, which way it faces) and a face */
  sprite?: { h: number; foot: number; faces: 1 | -1 };
  face?: boolean;
  tall?: number; // height on the map, if not the usual 42
  spot?: [number, number]; // where they like to stand, if they keep no shop
  place?: string; // the shop they keep
  hello: string[]; // things they say when you tap them
}

export const VILLAGERS: Villager[] = [
  { id: "mayor", name: "Mayor Rowan", species: "human", fur: "#f2b98a", belly: "#fff1d8", accent: "#c8383a", hair: "#5a301a", place: "hall", spot: [12, 10], sprite: { h: 74, foot: 0.5, faces: -1 }, face: true, tall: 74,
    hello: ["That storm hit us hard, but look around. We’re still standing!", "Every puzzle you finish puts another piece of town back.", "The repair list is on the board in the Town Hall."] },
  { id: "builder", name: "Juniper", species: "human", fur: "#f2b98a", belly: "#fff1d8", accent: "#c8383a", hair: "#6b3519", spot: [6, 12], sprite: { h: 68, foot: 0.38, faces: 1 }, face: true, tall: 68,
    hello: ["I’ve got the blueprints. You’ve got the words. Let’s build!", "Measure twice, spell once.", "I like a plan with lots of crossing words."] },
  { id: "clerk", name: "Inky", species: "cat", fur: "#8f8b99", belly: "#ffffff", accent: "#e8a020", spot: [11, 9], sprite: { h: 48, foot: 0.58, faces: 1 }, face: true,
    hello: ["Let me check my clipboard… yes! You’re on the list of my favorite people.", "One fountain, six lanterns, two benches… the storm kept me very busy.", "I do love a tidy list of words."] },
  { id: "rosie", name: "Rosie", species: "human", fur: "#f6c49b", belly: "#fff1d8", accent: "#b5622c", hair: "#5a2c18", hat: "bandana", spot: [13, 13], face: true,
    hello: ["Morning! Coffee’s hot, even if the café tables blew away.", "When my tables are back, the first cup’s on me.", "I name my drinks after good words. Try the ‘Marvelous’."] },
  { id: "bramble", name: "Bramble", species: "hedgehog", fur: "#b98a63", belly: "#f3dcc0", accent: "#4f8fbf", hat: "top",
    hello: ["I slept right through the storm. Woke up without a roof!", "I was mayor once. Rowan has better boots for it.", "I keep the old clock wound. Somebody has to."] },
  { id: "posy", name: "Posy", species: "rabbit", fur: "#f7eef0", belly: "#ffd9e2", accent: "#e8577e", hat: "flowers", place: "florist",
    hello: ["Oh! Hello! Do you like flowers? I like flowers.", "Every word is a little drop of water for my seedlings.", "Someone asked me for a frilled bloom today. Can you help?"] },
  { id: "honey", name: "Honey", species: "bear", fur: "#c98b4f", belly: "#f6d9a8", accent: "#e0a248", hat: "chef", place: "bakery",
    hello: ["Fresh from the oven! Well, nearly.", "Seven letters, one in the middle. Every word needs it, like butter.", "Find the word with all seven letters and I’ll put it in the window."] },
  { id: "quill", name: "Quill", species: "owl", fur: "#9a8a7a", belly: "#efe4d2", accent: "#3f5f7a", hat: "beret", place: "newsstand",
    hello: ["Hoo! The morning paper needs its crossword.", "News travels fast in a town this size."] },
  { id: "saffron", name: "Saffron", species: "cat", fur: "#f0b46a", belly: "#fff2dc", accent: "#3f6b5a", hat: "bow", place: "teahouse",
    hello: ["Five, seven, five. Sit, and listen to the kettle.", "A haiku hides in plain words. Find them, and the tree remembers."] },
  { id: "moss", name: "Moss", species: "frog", fur: "#8cc46a", belly: "#e9f5c9", accent: "#5e3a22", hat: "leaf", place: "garden",
    hello: ["Ribbit. Dirt is underrated.", "Every flower you grow can live here, for good."] },
  { id: "pip", name: "Pip", species: "duck", fur: "#fff6d6", belly: "#ffffff", accent: "#f2a33a",
    hello: ["Quack! Have you seen the river today? Sparkly.", "I’m practicing my spelling. D-U-C-K."] },
  { id: "biscuit", name: "Biscuit", species: "dog", fur: "#e9c79a", belly: "#fff4e2", accent: "#c8383a", hat: "cap", face: true, spot: [17, 19],
    hello: ["Woof! You’re the word helper, right?", "I buried a word somewhere. I forget where."] },
];

export const villager = (id: string) => VILLAGERS.find(v => v.id === id)!;

// painted cast art, loaded on first use
const art = new Map<string, HTMLImageElement>();
function image(file: string): HTMLImageElement | null {
  let i = art.get(file);
  if (!i) { i = new Image(); i.src = `${import.meta.env.BASE_URL}art/cast/${file}`; art.set(file, i); }
  return i.complete && i.naturalWidth ? i : null;
}
/** The figure on the town map: painted if there is art, otherwise drawn and inked to match it. */
export function drawWalker(c: CanvasRenderingContext2D, v: Villager, x: number, y: number, dir: number, step: number | null, t: number) {
  c.fillStyle = "rgba(40,30,60,.25)"; c.beginPath(); c.ellipse(x, y, 12, 4.5, 0, 0, 7); c.fill();
  const im = v.sprite && image(v.id + ".png");
  c.save(); c.translate(x, y);
  if (v.sprite && im) {
    const w = (v.sprite.h * im.naturalWidth) / im.naturalHeight, s = step == null ? 0 : Math.sin(step);
    c.scale(dir * v.sprite.faces, 1); c.translate(0, -Math.abs(s) * 2.5); c.rotate(s * 0.05);
    const breathe = step == null ? 1 + Math.sin(t * 2) * 0.008 : 1;
    c.drawImage(im, -w * v.sprite.foot, 2 - v.sprite.h * breathe, w, v.sprite.h * breathe);
  } else {
    c.scale(dir, 1);
    const pose = step == null ? ((t * 0.7 + v.id.length) % 4 < 0.12 ? "blink" : "idle") : String(Math.floor((step / (Math.PI * 2)) * 8) & 7);
    if (step == null) c.scale(1, 1 + Math.sin(t * 2) * 0.012);
    inked(c, `v:${v.id}:${pose}`, "1", [-24, -56, 24, 8], g => drawVillager(g, v, 0, 0, 1, 1, pose.length > 1 ? null : ((+pose + 0.5) / 8) * Math.PI * 2, pose === "blink" ? (4 - (v.id.length % 4) + 0.06) / 0.7 : (6 - (v.id.length % 4)) / 0.7, false), 1.4);
  }
  c.restore();
}

/**
 * Draw a villager standing at (x, y) (their feet). s scales it (1 = map size, about 40px tall).
 * dir: 1 faces right, -1 left. step: walking phase (radians) or null when standing.
 */
export function drawVillager(c: CanvasRenderingContext2D, v: Villager, x: number, y: number, s = 1, dir = 1, step: number | null = null, t = 0, talk = false) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  const bob = step == null ? Math.sin(t * 2) * 0.4 : Math.abs(Math.sin(step)) * -2;
  const ink = "#3b2a2a";
  // feet
  const f = step == null ? 0 : Math.sin(step) * 2.5;
  c.fillStyle = v.species === "duck" ? "#f2a33a" : v.species === "frog" ? v.fur : "#5a3a2a";
  c.beginPath(); c.ellipse(-4 + f, -1, 3.2, 2, 0, 0, 7); c.ellipse(4 - f, -1, 3.2, 2, 0, 0, 7); c.fill();
  c.translate(0, bob);
  // body
  const human = v.species === "human";
  c.fillStyle = human ? "#fff6e6" : v.fur; c.beginPath(); c.ellipse(0, -9, 8.5, 8, 0, 0, 7); c.fill();
  c.fillStyle = v.accent; // a little scarf or apron
  c.beginPath(); c.ellipse(0, -7, 8.6, 6, 0, 0, Math.PI); c.fill();
  if (human) { c.fillStyle = v.accent; c.fillRect(-4.5, -14, 9, 9); c.fillStyle = "#ffd36b"; c.fillRect(-3.8, -13, 1.6, 1.6); c.fillRect(2.2, -13, 1.6, 1.6); } // an apron
  else { c.fillStyle = v.belly; c.beginPath(); c.ellipse(0, -9, 4.6, 5, 0, 0, 7); c.fill(); }
  // arms
  c.fillStyle = v.fur; const sw = step == null ? (talk ? Math.sin(t * 8) * 2 : 0) : Math.sin(step) * 2;
  c.beginPath(); c.ellipse(-8.5, -10 + sw, 2.6, 4, 0.3, 0, 7); c.ellipse(8.5, -10 - sw, 2.6, 4, -0.3, 0, 7); c.fill();
  // head
  const hy = -26;
  if (v.species === "hedgehog") { // spines behind the head
    c.fillStyle = "#8f6a4c";
    c.beginPath(); for (let i = 0; i <= 13; i++) { const a = Math.PI * (0.85 + i * 0.1), R = i % 2 ? 18 : 13; c.lineTo(Math.cos(a) * R, hy + Math.sin(a) * R * 0.95); } c.fill();
  }
  if (v.species === "human") { c.fillStyle = v.hair!; for (const [x, y, q] of [[0, 0, 14], [-12, 5, 6], [12, 5, 6], [-10, -5, 7], [10, -5, 7]]) { c.beginPath(); c.arc(x, hy + y, q, 0, 7); c.fill(); } }
  ears(c, v, hy);
  c.fillStyle = v.fur; c.beginPath(); c.ellipse(0, hy, 12.5, 11, 0, 0, 7); c.fill();
  if (v.species === "owl") { c.fillStyle = v.belly; c.beginPath(); c.ellipse(-4.5, hy + 1, 5, 5.2, 0, 0, 7); c.ellipse(4.5, hy + 1, 5, 5.2, 0, 0, 7); c.fill(); }
  else if (v.species === "human") { c.fillStyle = v.hair!; c.beginPath(); c.ellipse(0, hy - 3, 13, 9.5, 0, Math.PI, 0); c.quadraticCurveTo(8, hy - 8, 2, hy - 8); c.quadraticCurveTo(-6, hy - 7, -13, hy - 1); c.fill(); }
  else { c.fillStyle = v.belly; c.beginPath(); c.ellipse(1.5, hy + 4.5, 7, 5, 0, 0, 7); c.fill(); }
  // eyes (blink now and then)
  const blink = (t * 0.7 + v.id.length) % 4 < 0.12;
  c.fillStyle = ink;
  for (const ex of [-4.5, 5.5]) {
    const ey = v.species === "frog" ? hy - 8 : hy - 0.5;
    if (v.species === "frog") { c.fillStyle = v.fur; c.beginPath(); c.arc(ex, ey, 4.4, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex, ey, 3.2, 0, 7); c.fill(); c.fillStyle = ink; }
    if (blink) { c.fillRect(ex - 2, ey, 4, 1.2); }
    else { c.beginPath(); c.ellipse(ex, ey, 1.9, 2.4, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex + 0.6, ey - 0.9, 0.7, 0, 7); c.fill(); c.fillStyle = ink; }
  }
  // cheeks
  c.fillStyle = "rgba(255,120,140,.45)"; c.beginPath(); c.ellipse(-8, hy + 4, 2.6, 1.6, 0, 0, 7); c.ellipse(9, hy + 4, 2.6, 1.6, 0, 0, 7); c.fill();
  // nose / beak / mouth
  if (v.species === "duck") { c.fillStyle = "#f2a33a"; c.beginPath(); c.ellipse(2, hy + 4, 5, 2.5, 0, 0, 7); c.fill(); }
  else if (human) { c.fillStyle = "#a8322f"; c.beginPath(); c.arc(0.8, hy + 4.2, 3, 0, Math.PI); c.fill(); }
  else if (v.species === "owl") { c.fillStyle = "#e8a33a"; c.beginPath(); c.moveTo(-1, hy + 2); c.lineTo(3, hy + 2); c.lineTo(1, hy + 6); c.fill(); }
  else {
    c.fillStyle = v.species === "bear" || v.species === "dog" ? "#4a2e22" : "#e2728a";
    c.beginPath(); c.ellipse(1, hy + 2.5, v.species === "dog" ? 2.2 : 1.6, 1.2, 0, 0, 7); c.fill();
    c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath();
    if (talk && Math.sin(t * 10) > 0) { c.fillStyle = "#b5474f"; c.ellipse(1, hy + 6, 1.8, 1.4, 0, 0, 7); c.fill(); }
    else { c.moveTo(-1.2, hy + 5); c.quadraticCurveTo(0, hy + 6.5, 1, hy + 5); c.quadraticCurveTo(2, hy + 6.5, 3.2, hy + 5); c.stroke(); }
  }
  hat(c, v, hy);
  c.restore();
}

function ears(c: CanvasRenderingContext2D, v: Villager, hy: number) {
  c.fillStyle = v.fur;
  const inner = v.belly;
  switch (v.species) {
    case "rabbit":
      for (const [x, a] of [[-5, -0.2], [5, 0.25]] as const) {
        c.save(); c.translate(x, hy - 8); c.rotate(a);
        c.fillStyle = v.fur; c.beginPath(); c.ellipse(0, -9, 3.8, 10, 0, 0, 7); c.fill();
        c.fillStyle = "#ffc2d3"; c.beginPath(); c.ellipse(0, -9, 1.8, 7, 0, 0, 7); c.fill(); c.restore();
      } break;
    case "bear": case "hedgehog":
      for (const x of [-8.5, 8.5]) { c.fillStyle = v.fur; c.beginPath(); c.arc(x, hy - 8, 4.2, 0, 7); c.fill(); c.fillStyle = inner; c.beginPath(); c.arc(x, hy - 8, 2.2, 0, 7); c.fill(); } break;
    case "cat":
      for (const sx of [-1, 1]) { c.fillStyle = v.fur; c.beginPath(); c.moveTo(sx * 11, hy - 3); c.lineTo(sx * 9, hy - 15); c.lineTo(sx * 2.5, hy - 9); c.fill(); c.fillStyle = "#ffc2d3"; c.beginPath(); c.moveTo(sx * 9.5, hy - 5); c.lineTo(sx * 8.6, hy - 12); c.lineTo(sx * 4.5, hy - 8.5); c.fill(); } break;
    case "owl":
      for (const sx of [-1, 1]) { c.fillStyle = shade(v.fur); c.beginPath(); c.moveTo(sx * 10, hy - 4); c.lineTo(sx * 11, hy - 14); c.lineTo(sx * 4, hy - 9); c.fill(); } break;
    case "dog":
      for (const sx of [-1, 1]) { c.fillStyle = shade(v.fur); c.beginPath(); c.ellipse(sx * 11, hy + 1, 3.6, 8, sx * -0.25, 0, 7); c.fill(); } break;
    default: break;
  }
}
const shade = (col: string) => {
  const n = parseInt(col.slice(1), 16), k = 0.75;
  return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`;
};

function hat(c: CanvasRenderingContext2D, v: Villager, hy: number) {
  switch (v.hat) {
    case "top":
      c.fillStyle = "#3b3346"; c.fillRect(-6, hy - 22, 12, 12); c.fillRect(-9.5, hy - 11, 19, 2.6);
      c.fillStyle = v.accent; c.fillRect(-6, hy - 14, 12, 2.4); break;
    case "bandana":
      c.fillStyle = "#e8383f"; c.beginPath(); c.ellipse(0, hy - 5, 13.4, 10, 0, Math.PI, 0); c.quadraticCurveTo(0, hy - 14, -13.4, hy - 5); c.fill();
      c.beginPath(); c.ellipse(9, hy - 15, 5, 2.6, -0.6, 0, 7); c.ellipse(4, hy - 17, 4.6, 2.4, 0.9, 0, 7); c.fill(); c.fillStyle = "#fff"; for (const [x, y] of [[-8, -12], [-2, -14.6], [8, -11]]) { c.beginPath(); c.arc(x, hy + y, 0.9, 0, 7); c.fill(); } break;
    case "cap":
      c.fillStyle = "#2c5fae"; c.beginPath(); c.ellipse(0, hy - 5, 12, 11, 0, Math.PI, 0); c.fill(); c.fillStyle = "#1f4585"; c.beginPath(); c.ellipse(8, hy - 5, 10, 3, 0.1, 0, 7); c.fill(); c.fillStyle = "#ffd36b"; c.beginPath(); c.arc(1, hy - 10.5, 3.2, 0, 7); c.fill(); break;
    case "chef":
      c.fillStyle = "#ffffff"; c.strokeStyle = "#e6dccb"; c.lineWidth = 0.8;
      c.beginPath(); c.arc(-4, hy - 14, 5, 0, 7); c.arc(4, hy - 14, 5, 0, 7); c.arc(0, hy - 17, 5.5, 0, 7); c.fill();
      c.fillRect(-6.5, hy - 13, 13, 5); c.strokeRect(-6.5, hy - 13, 13, 5); break;
    case "flowers":
      for (let i = 0; i < 5; i++) { const x = -9 + i * 4.5, y = hy - 9 - Math.sin((i / 4) * Math.PI) * 2; c.fillStyle = ["#e8577e", "#ffd166", "#ffffff", "#c77dff", "#e8577e"][i]; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 1.6, y + Math.sin(k * 1.26) * 1.6, 1.4, 0, 7); c.fill(); } c.fillStyle = "#ffd166"; c.beginPath(); c.arc(x, y, 0.9, 0, 7); c.fill(); }
      break;
    case "beret":
      c.fillStyle = v.accent; c.beginPath(); c.ellipse(-1, hy - 10, 10, 4, -0.15, 0, 7); c.fill(); c.fillRect(-1.5, hy - 16, 2, 3); break;
    case "leaf":
      c.fillStyle = "#4f9a3e"; c.beginPath(); c.moveTo(0, hy - 10); c.quadraticCurveTo(10, hy - 20, 14, hy - 12); c.quadraticCurveTo(6, hy - 8, 0, hy - 10); c.fill();
      c.strokeStyle = "#2f6b26"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, hy - 10); c.lineTo(12, hy - 13); c.stroke(); break;
    case "bow":
      c.fillStyle = v.accent; c.beginPath(); c.moveTo(6, hy - 10); c.lineTo(1, hy - 14); c.lineTo(1, hy - 6); c.fill(); c.beginPath(); c.moveTo(6, hy - 10); c.lineTo(11, hy - 14); c.lineTo(11, hy - 6); c.fill();
      c.beginPath(); c.arc(6, hy - 10, 1.8, 0, 7); c.fill(); break;
  }
}

/** A villager's portrait on its own small canvas (for dialogue boxes and shop headers). */
export function portrait(v: Villager, size = 96, t = 0, talk = false): HTMLCanvasElement {
  const cv = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.height = size * dpr; cv.style.width = cv.style.height = size + "px";
  paintPortrait(cv, v, t, talk);
  return cv;
}
export function paintPortrait(cv: HTMLCanvasElement, v: Villager, t = 0, talk = false) {
  const c = cv.getContext("2d")!, S = cv.width;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S);
  const face = v.face && image(v.id + "-face.jpg");
  if (face) { // the painted face in a cream ring
    const r = S * 0.46, bob = talk ? Math.sin(t * 9) * S * 0.012 : 0, z = S * 1.02;
    c.save(); c.beginPath(); c.arc(S / 2, S / 2, r, 0, 7); c.clip(); c.drawImage(face, (S - z) / 2, (S - z) / 2 + bob, z, z); c.restore();
    c.lineWidth = S * 0.05; c.strokeStyle = "#fff3d2"; c.beginPath(); c.arc(S / 2, S / 2, r, 0, 7); c.stroke();
    c.lineWidth = S * 0.018; c.strokeStyle = "#7a431b"; c.beginPath(); c.arc(S / 2, S / 2, r + S * 0.027, 0, 7); c.stroke();
    return;
  }
  drawVillager(c, v, S / 2, S * 0.9, S / 48, 1, null, t, talk);
}
