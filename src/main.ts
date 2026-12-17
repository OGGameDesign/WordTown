import "./style.css";
import { dayKey } from "./core/date";
import { emit } from "./core/events";
import { resetSave, S } from "./core/save";
import { loadDict } from "./words/dict";
import { Town } from "./town/scene";
import { playStorm } from "./town/storm";
import { placeById, type PlaceDef } from "./town/map";
import { villager, type Villager } from "./people/villagers";
import { openPlace, placeKey, placeOpen } from "./places/place";
import { floristRound, showFlower, styleFlower } from "./places/florist/florist";
import { dailyBakery } from "./places/bakery/bakery";
import { makeHall } from "./places/hall/hall";
import { closeTalk, coinPill, holdCoins, landCoins, markIntro, mountHud, talk, talking } from "./ui/hud";
import { h, toast } from "./ui/dom";
import type { GameId } from "./ui/games";
import { burst, flyCoins } from "./ui/fx";
import { sfx } from "./ui/sfx";
import { startMusic } from "./ui/music";
import { takeUnseen } from "./quests/rewards";
import { pending, RESTORES } from "./quests/restore";
import { openMenu } from "./menu/menu";
import { openLevel } from "./places/level/level";
import { dailyCrossword, gameOf, levelById, type Level } from "./places/level/levels";
import { DAILIES, dailyFrom, dailyOrder, dailyState, isDaily, type DailyId } from "./quests/daily";
import { nextStep, questById, questFrom, QUESTS, questState } from "./quests/story";
import { mountTracker, paintTracker } from "./ui/tracker";
import { floristDay } from "./words/generators/wheel";
import { hiveDay } from "./words/generators/hive";

const OPEN = new Set(["hall", "florist", "bakery"]);

async function boot() {
  const loading = h("div", { class: "loading" }, h("b", {}, "WordTown"), h("span", {}, "Waking up the villagers…"));
  document.body.append(loading);
  await loadDict();
  const cv = h("canvas", { class: "town", "aria-label": "The town. Tap a building to go in, or a villager to talk." }) as HTMLCanvasElement;
  document.body.prepend(cv);
  mountHud();
  startMusic();

  const enter = (id: string) => {
    const p = placeById(id);
    if (!OPEN.has(id)) return lockedTalk(p);
    if (isDaily(id)) return playDaily(id);
    closeTalk();
    town.stop();
    const make = (ctx: any) => makeHall(ctx, (what: string) => {
      const [kind, id] = what.split(":");
      ctx.close();
      if (kind === "daily") playDaily(id as DailyId); else playQuest(id);
    });
    const line = villager(p.keeper!).hello[0];
    openPlace({ id, title: p.name, keeper: p.keeper!, line, theme: id, make, onClose: () => arrive() });
  };
  const lockedTalk = (p: PlaceDef) => talk(villager("mayor"), [`Ah, the ${p.name}. Not open yet, I’m afraid.`, "The storm left it in pieces. Help the shops that are open and we’ll get to it."]);

  const lockedDaily = (id: DailyId) => { const f = DAILIES[dailyOrder()[0]]; talk(villager(DAILIES[id].giver), [`I’m still setting up! Could you help ${f.who} first? Then come and see me.`], [{ label: `Find ${f.who}`, run: () => meet(f.giver) }]); };
  const play = (l: Level, next?: () => void) => { closeTalk(); town.stop(); openLevel(l, { menu: showMenu, town: showTown, level: id => play(levelById(id)), next }); };
  const playQuest = (id: string) => play(levelById(nextStep(questById(id)).level));
  const playDaily = (id: DailyId) => (dailyState(id) === "locked" ? lockedDaily(id) : id === "crossword" ? play(dailyCrossword(dayKey())) : id === "bakery" ? play(dailyBakery(dayKey())) : playFlorist());
  /** today's three wheels one after another, then styling the flower with the town behind */
  const playFlorist = () => {
    closeTalk();
    if (dailyState("florist") === "done") return showFlower();
    const l = floristRound(dayKey());
    if (l) play(l, playFlorist); else { if (!town.running) showTown(); styleFlower(() => arrive()); }
  };

  /** everything a villager has to offer: their story quest, today's quest, their shop, or just a chat */
  function chat(v: Villager) {
    if (v.id === "mayor" && !S.intro) return intro();
    const q = questFrom(v.id), d = dailyFrom(v.id), ds = d && dailyState(d), acts: { label: string; run: () => void; game?: GameId; note?: string }[] = [];
    if (q) acts.push({ label: nextStep(q).label, run: () => playQuest(q.id), game: gameOf(levelById(nextStep(q).level)), note: q.steps.length > 1 ? `Part ${q.steps.indexOf(nextStep(q)) + 1} of ${q.steps.length}` : "" });
    if (d && ds === "open") acts.push({ label: `Today’s quest: ${d === "crossword" ? "crossword" : d === "bakery" ? "baking" : "flower order"}`, run: () => playDaily(d), game: DAILIES[d].game, note: q ? "Today" : "" });
    else if (d && ds === "done" && d !== "crossword") acts.push({ label: d === "florist" ? "See today’s flower" : "Bake some more", run: () => playDaily(d) });
    else if (v.place === "hall") acts.push({ label: "See the quest board", run: () => enter("hall") });
    if (q) return talk(v, nextStep(q) === q.steps[0] ? q.ask : [`We’re getting there! Next: ${nextStep(q).label.toLowerCase()}.`], acts);
    if (ds === "locked") return lockedDaily(d!);
    if (ds === "open") return talk(v, [d === "crossword" ? "Today’s crossword is ready! Pencil or pen?" : v.hello[0]], acts);
    const waiting = QUESTS.find(x => x.giver === v.id && questState(x) === "locked"), done = QUESTS.filter(x => x.giver === v.id && questState(x) === "done");
    if (waiting) return talk(v, [waiting.locked!], [{ label: `Find ${villager(questById(waiting.needs!).giver).name}`, run: () => meet(questById(waiting.needs!).giver) }]);
    const lines = [...v.hello, ...done.map(x => x.thanks)];
    talk(v, [lines[Math.floor(Math.random() * lines.length)]], acts);
  }
  const meet = (id: string) => { closeTalk(); town.find(id); setTimeout(() => { if (town.running && !placeOpen() && !talking()) chat(villager(id)); }, 650); };

  const town = new Town(cv, {
    level: id => S.levels[id] || 1,
    isOpen: id => OPEN.has(id),
    lotLabel: () => "Coming soon",
    bubble: id => {
      if (id === "mayor") return S.intro ? null : "story";
      if (questFrom(id)) return "story";
      const d = dailyFrom(id);
      return d && dailyState(d) === "open" ? "daily" : null;
    },
    built: id => S.built.includes(id),
    quest: id => meet(questById(id).giver),
    openPlace: p => enter(p.id),
    talk: chat,
  });
  mountTracker(meet);
  // screens: the main menu, the bridge puzzle, and the town behind them both
  let dailyWas = dailyState(dailyOrder()[0]);
  const arrive = () => {
    town.start();
    paintTracker();
    let wait = 0;
    const first = dailyOrder()[0], justOpened = dailyWas === "open" && dailyState(first) === "done";
    dailyWas = dailyState(first);
    const news = pending.splice(0), coins = takeUnseen();
    if (news.length) holdCoins(coins);
    for (const [i, id] of news.entries()) { // show off whatever was just restored, one at a time
      const fix = RESTORES.find(x => x.id === id), line = fix ? `${fix.name} ${/s$/.test(fix.name) ? "are" : "is"} back!` : questById(id).back;
      const at = town.reveal(id, wait);
      const share = Math.floor((coins * (i + 1)) / news.length) - Math.floor((coins * i) / news.length), big = !fix;
      town.later(at, () => {
        const p = town.onScreen(id);
        toast(line, "good"); sfx("boing");
        burst(p.x, p.y, big ? { paper: 120, stars: 22, power: 1.15 } : { paper: 50, stars: 12, power: 0.8 });
        if (big) town.later(0.7, () => { const q = town.onScreen(id); burst(q.x - 130, q.y, { paper: 45, stars: 8 }); burst(q.x + 130, q.y, { paper: 45, stars: 8 }); sfx("star"); });
      });
      town.later(at + 0.9, () => { const p = town.onScreen(id); flyCoins(p.x, p.y, share, coinPill, n => { landCoins(n); sfx("coin"); }); });
      wait = at + (big ? 3.4 : 2.8);
    }
    if (news.length) town.later(wait, () => town.settle());
    if (justOpened) town.later(wait + 0.3, () => { toast("Two more daily quests unlocked!", "good"); sfx("star"); });
  };
  const showTown = () => { arrive(); if (!S.intro) setTimeout(() => { if (!placeOpen() && !talking() && !document.querySelector(".menu, .bridge")) intro(); }, 600); };
  const showMenu = () => { closeTalk(); town.stop(); openMenu(S.intro ? showTown : opening, restart); };
  const opening = () => playStorm(town, showTown);
  /** wipe the save and everything the page still remembers about it, then play from the opening */
  const restart = () => {
    resetSave();
    pending.length = 0; takeUnseen(); landCoins(Infinity);
    dailyWas = dailyState(dailyOrder()[0]);
    town.reset(); paintTracker(); emit("wallet");
    opening();
  };
  addEventListener("wt:menu", showMenu);
  showMenu();
  loading.remove();
  if (import.meta.env.DEV) Object.assign(window, { wt: { enter, play: (id: string) => (id === "crossword" ? playDaily(id) : play(levelById(id))), chat: (id: string) => chat(villager(id)), dailyOrder, dailyCrossword, dailyBakery, floristRound, levelById, town, get S() { return S; }, opening, floristDay, hiveDay } }); // for poking at it from the console

  function intro() {
    talk(villager("mayor"), [
      "You made it! Welcome to WordTown. I’m Mayor Rowan.",
      "The big storm knocked down half of what we love. But this town runs on words, and words can fix it.",
      "When someone lights up with a !, they need your help. Gold is for the big repairs, pink is for today’s quests.",
      "Each day starts with one pink quest. Finish it and two more open up, and every one brings back something we lost.",
    ], [{ label: "Meet Juniper", run: () => meet("builder") }]);
    markIntro();
  }

  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector(".menu, .bridge")) return;
    if (e.key === "Escape") { if (talking()) closeTalk(); else if (placeOpen()) (document.querySelector(".place .back") as HTMLElement)?.click(); return; }
    if (placeOpen() && placeKey(e)) e.preventDefault();
  });
  // a new day while the page is open: reload to roll the new puzzles
  const today = dayKey();
  setInterval(() => { if (dayKey() !== today && !placeOpen() && !document.querySelector(".bridge")) location.reload(); }, 60_000);
}
boot();
