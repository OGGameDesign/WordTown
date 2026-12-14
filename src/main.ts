import "./style.css";
import { dayKey } from "./core/date";
import { S } from "./core/save";
import { loadDict } from "./words/dict";
import { Town } from "./town/scene";
import { placeById, type PlaceDef } from "./town/map";
import { villager, type Villager } from "./people/villagers";
import { openPlace, placeKey, placeOpen } from "./places/place";
import { makeFlorist, floristStatus } from "./places/florist/florist";
import { makeBakery, bakeryStatus } from "./places/bakery/bakery";
import { makeHall } from "./places/hall/hall";
import { closeTalk, markIntro, mountHud, talk, talking } from "./ui/hud";
import { h } from "./ui/dom";
import { floristDay } from "./words/generators/wheel";
import { hiveDay } from "./words/generators/hive";

const OPEN = new Set(["hall", "florist", "bakery"]);
const STATUS: Record<string, () => string> = { florist: floristStatus, bakery: bakeryStatus };

async function boot() {
  const loading = h("div", { class: "loading" }, h("b", {}, "Word Town"), h("span", {}, "Waking up the villagers…"));
  document.body.append(loading);
  await loadDict();
  const cv = h("canvas", { class: "town", "aria-label": "The town. Tap a building to go in, or a villager to talk." }) as HTMLCanvasElement;
  document.body.prepend(cv);
  mountHud();

  const enter = (id: string) => {
    const p = placeById(id);
    if (!OPEN.has(id)) return lockedTalk(p);
    closeTalk();
    town.stop();
    const make = id === "florist" ? makeFlorist : id === "bakery" ? makeBakery : (ctx: any) => makeHall(ctx, (pid: string) => enter(pid));
    const line = villager(p.keeper!).hello[0];
    openPlace({ id, title: p.name, keeper: p.keeper!, line, theme: id, make, onClose: () => town.start() });
  };
  const lockedTalk = (p: PlaceDef) => talk(villager("bramble"), [`Ah, the ${p.name}. Not open yet, I’m afraid.`, "Help the shops around town and we’ll raise the funds to open it. Projects are on the board at the Town Hall."]);

  const town = new Town(cv, {
    level: id => S.levels[id] || 1,
    isOpen: id => OPEN.has(id),
    lotLabel: () => "Coming soon",
    bubble: id => {
      if (id === "bramble") return S.intro ? null : "quest";
      const v = villager(id);
      if (!v.place || !STATUS[v.place]) return null;
      return STATUS[v.place]() === "done" ? null : "quest";
    },
    openPlace: p => enter(p.id),
    talk: (v: Villager) => {
      if (v.id === "bramble" && !S.intro) return intro();
      const lines = [v.hello[Math.floor(Math.random() * v.hello.length)]];
      const acts = v.place && OPEN.has(v.place) ? [{ label: `Visit ${placeById(v.place).name}`, run: () => enter(v.place!) }] : [];
      talk(v, lines, acts);
    },
  });
  town.start();
  loading.remove();
  if (import.meta.env.DEV) Object.assign(window, { wt: { enter, town, S, floristDay, hiveDay } }); // for poking at it from the console

  function intro() {
    talk(villager("bramble"), [
      "Oh! A visitor! Welcome to Word Town. I’m Mayor Bramble.",
      "We’re a small town with big dreams, and everyone here runs on words.",
      "Posy at the Florist needs words to grow her flowers. Honey at the Bakery bakes with them!",
      "Help them each day and the whole town will grow, and what we build together stays.",
      "Look for the ! over a villager’s head. That means they could use your help.",
    ], [{ label: "Open the Town Hall", run: () => enter("hall") }]);
    markIntro();
  }
  if (!S.intro) setTimeout(() => { if (!placeOpen() && !talking()) intro(); }, 600);

  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") { if (document.querySelector(".modal")) document.querySelector(".modal")!.remove(); else if (talking()) closeTalk(); else if (placeOpen()) (document.querySelector(".place .back") as HTMLElement)?.click(); return; }
    if (placeOpen() && placeKey(e)) e.preventDefault();
  });
  // a new day while the page is open: reload to roll the new puzzles
  const today = dayKey();
  setInterval(() => { if (dayKey() !== today && !placeOpen()) location.reload(); }, 60_000);
}
boot();
