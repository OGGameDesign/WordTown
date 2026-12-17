// The painted wheel puzzle: plays any Level from levels.ts. Everything sits on a fixed-size stage
// (1671×941, the size of the art, or 941×1671 on tall screens) that is scaled to fit the window. The bridge
// uses the full painted HUD; the others add a little scene showing what your words are doing.
import "./level.css";
import { S, save } from "../../core/save";
import { paintPortrait, villager } from "../../people/villagers";
import { nextRestore, pending } from "../../quests/restore";
import { finish, pay } from "../../quests/rewards";
import { questOfLevel } from "../../quests/story";
import { isValid } from "../../words/dict";
import { dialog, soundToggle } from "../../ui/dialog";
import { musicToggle } from "../../ui/music";
import { h, reduced, toast } from "../../ui/dom";
import { burst } from "../../ui/fx";
import { sfx } from "../../ui/sfx";
import { flowerX, Garden } from "./garden";
import type { Level } from "./levels";
import { allSeven, allWords, fits, freshState, golden, hint, minLen, points, progressOf, scoreOf, starsOf, submit, timeBonus, type LevelState } from "./logic";
import { drawScene, SH, SW } from "./scenes";

const STAR = "M0-10 2.9-3.6 9.8-2.9 4.6 1.8 6.1 8.6 0 5 -6.1 8.6 -4.6 1.8 -9.8-2.9 -2.9-3.6Z";
const starSvg = (cls = "") => `<svg class="star ${cls}" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
const icon = (d: string) => h("i", { class: "ico", "aria-hidden": "true", html: `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>` });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export interface Exits { menu: () => void; town: () => void; level: (id: string) => void; next?: () => void }
export function openLevel(L: Level, go: Exits) {
  const KEY = L.daily ? `${L.daily}:${L.id}` : "level:" + L.id, ALL = allWords(L), SECRETS = L.secrets, plain = L.id !== "bridge";
  const isSecret = (w: string) => w in SECRETS, quest = L.daily ? undefined : questOfLevel(L.id), face = villager(L.giver);
  const solved = () => L.words.filter(w => st.found.includes(w)).length;
  const hive = L.kind === "hive", open = hive || L.kind === "count"; // open: the list only shows what you have found
  const tally = () => (open ? st.found.length : solved());
  const saved = S.puzzles[KEY]?.extra as unknown as LevelState | undefined;
  let st: LevelState = { ...freshState(L), ...(saved ? structuredClone(saved) : { found: [...(S.puzzles[KEY]?.found ?? [])], won: !!S.puzzles[KEY]?.done }) };
  st.found = st.found.filter(w => fits(L, w)); // a daily saved before its puzzle changed
  let order = [...L.letters], picks: number[] = [], tab: "all" | "secret" = "all", paused = 0, fresh = "";
  let before = !!S.puzzles[KEY]?.done; // finished on an earlier visit: stays finished while Solve plays it again
  const garden = L.chains && new Garden(L, st);
  const persist = () => { S.puzzles[KEY] = { found: st.found, done: st.won || before, extra: st as any }; save(); };
  const base = import.meta.env.BASE_URL;

  // ---- pieces
  const score = h("b", {}), time = h("b", {}), fill = h("i", {}), stars = h("div", { class: "bStars", role: "img" }, fill);
  const list = h("div", { class: "bList", tabindex: 0, role: "list", "aria-label": "Words" });
  const tabAll = h("button", { class: "bTab blue", onclick: () => { tab = "all"; paintList(); } });
  const tabSec = h("button", { class: "bTab purple", onclick: () => { tab = "secret"; paintList(); } });
  const wheel = h("div", { class: "bWheel" });
  const giver = h("canvas", { class: "bGiver", width: 400, height: 400, "aria-hidden": "true" }) as HTMLCanvasElement;
  const scene = h("canvas", { class: "bScene", width: SW * 2, height: SH * 2, role: "img", "aria-label": L.aim }) as HTMLCanvasElement;
  const tray = h("div", { class: "bTiles", "aria-live": "polite" });
  const bubble = h("div", { class: "bBubble", role: "status" }, L.goal);
  const hintN = h("span", { class: "bCount" });
  const bSubmit = h("button", { class: "gloss green bSubmit", onclick: () => enter() }, "✓ Submit") as HTMLButtonElement;
  const bHint = h("button", { class: "gloss blue bHint", onclick: () => useHint() }, icon("M9 18h6M10 21h4M9 15c0-2-3-3-3-6.500a6 6 0 0 1 12 0c0 3.500-3 4.500-3 6.500z"), "Hint", hintN) as HTMLButtonElement;
  const stage = h("div", { class: "stage" },
    h("div", { class: "bStat bScore", html: starSvg() }, h("span", {}, "Score", score)), stars,
    h("div", { class: "bStat bTime" }, h("em", { "aria-hidden": "true" }), h("span", {}, "Time", time)),
    h("button", { class: "gloss bTown", "aria-label": "Back to town", onclick: leave(() => { go.town(); if (st.found.length && !st.won) toast("Saved! Your words will be waiting.", "good"); }) }, icon("M3 12 12 4l9 8M6 10v10h12V10M10 20v-6h4v6"), "Town"),
    h("button", { class: "bRound bHelp", "aria-label": "How to play", onclick: () => help() }, "?"),
    h("button", { class: "bRound bGear", "aria-label": "Pause and settings", onclick: () => settings() }, "⚙︎"),
    h("section", { class: "bPanel" }, h("div", { class: "bTabs" }, ...(L.kind === "list" && !L.chains ? [tabAll, tabSec] : [h("h2", {}, hive ? "Fresh from the Oven" : L.kind === "count" ? `Find ${L.target} Words` : L.chains ? "Growing Words" : L.kind === "orders" ? "Orders" : L.id === "house" ? "The Plan" : "Crossword")])), list),
    wheel,
    h("div", { class: "bTray" }, tray, h("button", { class: "bBack", "aria-label": "Remove last letter", onclick: () => undo() }, "⬅︎")),
    h("div", { class: "bCat" }, plain ? giver : h("img", { src: `${base}art/cat.jpg`, alt: "" })), bubble,
    plain && h("div", { class: "bTitle" }, h("small", {}, L.daily ? `Daily quest${L.part ? ` · Part ${L.part[0]} of ${L.part[1]}` : ""}` : `${quest!.name}${quest!.steps.length > 1 ? ` · Part ${quest!.steps.findIndex(x => x.level === L.id) + 1} of ${quest!.steps.length}` : ""}`), h("b", {}, L.title)),
    plain && scene,
    h("button", { class: "gloss purple bShuffle", onclick: () => shuffleWheel() }, icon("M2 7h4l9 10h5M2 17h4l3-3.4M12 10.4 15 7h5M17.5 4l3 3-3 3M17.5 14l3 3-3 3"), "Shuffle"), bSubmit, bHint);
  const el = h("main", { class: `bridge kind-${L.kind}${plain ? " plain" : ""}`, "aria-label": L.title },
    h("div", { class: "bBlur", style: `background-image:url(${base}art/${plain ? `back-${L.art}` : "bridge"}.jpg)` }),
    !plain && h("div", { class: "bArt" }, h("div", { class: "bPave", style: `background-image:url(${base}art/paving.jpg)` }), h("img", { src: `${base}art/bridge.jpg`, alt: "" })), stage);

  // ---- painting
  let talkUntil = 0;
  const say = (t: string) => { bubble.textContent = t; talkUntil = performance.now() + 400 + t.length * 30; if (!reduced.matches) bubble.animate([{ transform: "scale(.9)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], 260); };
  const paintTime = () => { time.textContent = clock(Math.ceil(st.left)); };
  function paintStats() {
    const n = scoreOf(L, st), k = starsOf(L, st);
    score.textContent = n.toLocaleString();
    fill.style.width = progressOf(L, st) * 100 + "%";
    stars.querySelectorAll("svg").forEach(s => s.remove());
    stars.insertAdjacentHTML("beforeend", [0, 1, 2].map(i => starSvg(i < k ? "on" : "off")).join(""));
    stars.setAttribute("aria-label", `${k} of 3 stars`);
    hintN.textContent = String(st.hints); bHint.disabled = st.hints <= 0;
    bHint.setAttribute("aria-label", `Hint, ${st.hints} left`);
  }
  function paintList() {
    const secrets = Object.keys(SECRETS), has = (w: string) => st.found.includes(w);
    const blanks = (w: string) => (has(w) ? w.toUpperCase() : [...w].map((ch, i) => (i < (st.shown[w] || 0) ? ch.toUpperCase() : "_")).join(" "));
    if (L.kind === "orders") {
      list.replaceChildren(...L.words.map(w => h("div", { class: `bOrder${has(w) ? " got" : ""}${w === fresh ? " new" : ""}`, role: "listitem" }, h("small", {}, `${L.clues![w][0]}: ${L.clues![w][1]}`), h("b", { "aria-label": has(w) ? w : `${w.length} letters` }, blanks(w)), h("i", { "aria-hidden": "true" }, has(w) ? "☕" : ""))));
      list.querySelector(".new")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (L.kind === "grid") {
      const g = L.grid!, cells = new Map<string, { ch: string; on: boolean; hot: boolean }>();
      for (const p of g.placed) [...p.word].forEach((ch, i) => {
        const key = p.down ? `${p.c},${p.r + i}` : `${p.c + i},${p.r}`, was = cells.get(key);
        cells.set(key, { ch, on: was?.on || has(p.word) || i < (st.shown[p.word] || 0), hot: was?.hot || p.word === fresh });
      });
      const box = h("div", { class: "bGrid", style: `--w:${g.w};--h:${g.h}` }, ...[...cells].map(([key, x]) => { const [c, r] = key.split(","); return h("span", { class: `cell${x.on ? " on" : ""}${x.hot ? " new" : ""}`, style: `grid-area:${+r + 1}/${+c + 1}` }, x.on ? x.ch.toUpperCase() : ""); }));
      list.replaceChildren(box, h("p", { class: "bBonus" }, `${solved()} of ${L.words.length} words`));
      return;
    }
    if (open) { // found words, newest first, then hinted ones, then the empty places still to fill
      const hinted = ALL.filter(w => st.shown[w] && !has(w)), all7 = (w: string) => allSeven(L, w) || isSecret(w);
      const rows = [...st.found].reverse().map(w => h("div", { class: `bRow got${all7(w) ? " sec" : ""}${w === fresh ? " new" : ""}`, role: "listitem" }, h("span", {}, w.toUpperCase()), h("i", { class: "pts" }, (all7(w) ? "★ " : "") + points(L, w))));
      const empty = L.kind === "count" ? Math.max(0, L.target! - st.found.length - hinted.length) : 0;
      list.replaceChildren(...hinted.map(w => h("div", { class: `bRow${w === fresh ? " new" : ""}`, role: "listitem" }, h("span", { "aria-label": `${w.length} letters, starts ${w.slice(0, st.shown[w])}` }, blanks(w)))), ...rows,
        ...Array.from({ length: empty }, () => h("div", { class: "bRow empty", role: "listitem", "aria-label": "a word to find" })),
        h("p", { class: "bBonus" }, hive ? (st.found.some(w => allSeven(L, w)) ? "★ You baked the special of the day!" : "★ Special of the day: a word that uses all seven letters.") : st.found.some(isSecret) ? "★ You found the bloom word!" : "★ Bloom word: it uses every letter."));
      if (hive && !rows.length && !hinted.length) list.prepend(h("p", { class: "bBonus" }, "The shelves are empty. Bake something!"));
      list.querySelector(".new")?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (L.chains) {
      list.replaceChildren(...L.chains.map(chain => {
        const next = chain.find(w => !has(w)), last = chain[chain.length - 1], n = has(last) ? 3 : chain.filter(has).length;
        return h("div", { class: `bChain${n === 3 ? " got" : ""}${chain.includes(fresh) ? " new" : ""}`, role: "listitem" },
          h("i", { "aria-hidden": "true" }, n === 3 ? "🌸" : n === 2 ? "🌷" : n === 1 ? "🌿" : "🌱"),
          h("p", {}, ...chain.map(w => h("b", { class: has(w) ? "" : "no", "aria-label": has(w) ? w : `${w.length} letters` }, has(w) ? w.toUpperCase() : "•".repeat(w.length)))),
          next ? h("div", { class: "cells", "aria-hidden": "true" }, ...[...next].map((ch, i) => h("span", { class: i < (st.shown[next] || 0) ? "on" : "" }, i < (st.shown[next] || 0) ? ch.toUpperCase() : "")), next === last && h("small", {}, SECRETS[last])) : h("small", {}, SECRETS[last]));
      }));
      const extra = st.found.filter(w => !ALL.includes(w));
      if (extra.length) list.append(h("p", { class: "bBonus" }, `Bonus: ${extra.join(", ").toUpperCase()}`));
      list.querySelector(".new")?.scrollIntoView({ block: "nearest" });
      return;
    }
    tabAll.innerHTML = `★ All Words<br>(${ALL.filter(has).length}/${ALL.length})`;
    tabSec.innerHTML = `✦ Secret<br>Words (${secrets.filter(has).length}/${secrets.length})`;
    tabAll.setAttribute("aria-pressed", String(tab === "all")); tabSec.setAttribute("aria-pressed", String(tab === "secret"));
    const row = (w: string) => {
      const got = has(w), sec = isSecret(w), n = st.shown[w] || 0;
      const text = blanks(w);
      const r = h("div", { class: `bRow${got ? " got" : ""}${sec ? " sec" : ""}${w === fresh ? " new" : ""}`, role: "listitem", "data-w": w },
        h("span", { "aria-label": got ? w : `${w.length} letters${n ? `, starts ${w.slice(0, n)}` : ""}` }, text), h("i", { "aria-hidden": "true" }, sec ? "✦" : got ? "✔" : ""));
      return tab === "secret" ? h("div", { class: "bClue" }, h("p", {}, SECRETS[w]), r) : r;
    };
    const bonus = st.found.filter(w => !ALL.includes(w));
    list.replaceChildren(...(tab === "secret" ? secrets : [...L.words, ...secrets]).map(row),
      ...(tab === "all" && bonus.length ? [h("p", { class: "bBonus" }, `Bonus: ${bonus.join(", ").toUpperCase()}`)] : []));
    list.querySelector(".new")?.scrollIntoView({ block: "nearest" });
  }
  function paintPicks() {
    tray.style.setProperty("--k", String(Math.min(1, 7 / picks.length)));
    tray.replaceChildren(...picks.map(i => h("span", { class: `bTile${order[i] === (L.center ?? L.must) ? " gold" : ""}` }, order[i].toUpperCase())));
    wheel.querySelectorAll<HTMLElement>("[data-i]").forEach(b => b.classList.toggle("on", picks.includes(+b.dataset.i!)));
    bSubmit.disabled = picks.length < minLen(L);
  }
  function paintHive() { // six cells around the golden one everybody needs, in the same frame as the wheel
    const cell = (i: number) => {
      const a = (i * Math.PI) / 3, mid = i === 6, x = mid ? 0 : Math.sin(a) * 113, y = mid ? 0 : -Math.cos(a) * 113, ch = order[i].toUpperCase();
      const d = Array.from({ length: 6 }, (_, k) => `${(x + Math.cos((k * Math.PI) / 3) * 61).toFixed(1)} ${(y + Math.sin((k * Math.PI) / 3) * 61).toFixed(1)}`).join("L");
      return `<g class="wedge${mid ? " must" : ""}" data-i="${i}" role="button" tabindex="0" aria-label="${ch}${mid ? ", in every word" : ""}"><path d="M${d}Z"/><text x="${x.toFixed(1)}" y="${(y + 27).toFixed(1)}">${ch}</text></g>`;
    };
    wheel.classList.add("hive");
    wheel.innerHTML = `<svg viewBox="-216 -216 432 432"><defs><linearGradient id="bGold" x2="0" y2="1"><stop stop-color="#ffe07a"/><stop offset=".5" stop-color="#f5a91f"/><stop offset="1" stop-color="#c9730f"/></linearGradient></defs>
      <circle r="213" fill="#7a3f12"/><circle r="208" fill="url(#bGold)"/><circle r="192" fill="#8a4a17"/><circle r="188" fill="#d98a2b"/>${order.map((_, i) => cell(i)).join("")}</svg>`;
    paintPicks();
  }
  function paintWheel() {
    if (hive) return paintHive();
    // cream wedges, one per letter, letters upright
    const pt = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
    const ring = L.center ? order.slice(0, -1) : order; // the golden letter sits in the middle, always last
    const wedges = ring.map((ch, i) => {
      const w = Math.PI / ring.length, a = i * w * 2;
      const d = `M${pt(a - w + .13, 70)}L${pt(a - w + .05, 172)}A172 172 0 0 1 ${pt(a + w - .05, 172)}L${pt(a + w - .13, 70)}A70 70 0 0 0 ${pt(a - w + .13, 70)}Z`;
      const [x, y] = pt(a, 126).split(" ");
      return `<g class="wedge" data-i="${i}" role="button" tabindex="0" aria-label="${ch.toUpperCase()}"><path d="${d}"/><text x="${x}" y="${+y + 30}">${ch.toUpperCase()}</text></g>`;
    }).join("");
    const C = L.center?.toUpperCase();
    const hub = C ? `<g class="wedge mid" data-i="${ring.length}" role="button" tabindex="0" aria-label="${C}, golden letter, double points"><circle r="64" fill="#8a4a17"/><circle class="cap" r="59"/><text y="22">${C}</text><text class="x2" y="46">×2</text></g>`
      : `<circle r="57" fill="#8a4a17"/><circle r="53" fill="url(#bGold)"/><circle r="43" fill="#f2a51d"/><path class="hub" transform="scale(3.5)" d="${STAR}"/>`;
    wheel.innerHTML = `<svg viewBox="-216 -216 432 432"><defs><linearGradient id="bGold" x2="0" y2="1"><stop stop-color="#ffe07a"/><stop offset=".5" stop-color="#f5a91f"/><stop offset="1" stop-color="#c9730f"/></linearGradient></defs>
      <circle r="213" fill="#7a3f12"/><circle r="208" fill="url(#bGold)"/><circle r="186" fill="#8a4a17"/><circle r="182" fill="#eebf78"/>${wedges}${hub}</svg>`;
    paintPicks();
  }

  // ---- playing
  const add = (i: number) => { if (!showing && (hive ? picks.length < 14 : !picks.includes(i))) { picks.push(i); sfx("tap"); paintPicks(); } };
  let showing: ((quit?: boolean) => void) | null = null, lastWord = -9;
  const undo = () => { if (picks.length) { picks.pop(); sfx("tap"); paintPicks(); } };
  const clear = () => { picks = []; paintPicks(); };
  function shuffleWheel() {
    const was = order.join("");
    const mix = (cs: string[]) => cs.map(c => [Math.random(), c] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    do order = L.center || hive ? [...mix(order.slice(0, -1)), order[order.length - 1]] : mix(order); while (order.join("") === was);
    picks = []; paintWheel(); sfx("tap");
    if (!reduced.matches) wheel.animate([{ transform: "rotate(-50deg) scale(.94)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  }
  function enter() {
    if (showing) return;
    const word = picks.map(i => order[i]).join("");
    if (hive && word.length >= 4 && !word.includes(L.must!)) { say(`Every word needs the golden ${L.must!.toUpperCase()}.`); sfx("bad"); return clear(); }
    const before = starsOf(L, st), res = submit(L, st, word, isValid), W = word.toUpperCase();
    if (res === "short" || res === "repeat" || res === "unknown") {
      say(res === "short" ? `Words need at least ${minLen(L)} letters.` : res === "repeat" ? `You already found ${W}!` : `${W} isn’t in my dictionary.`);
      sfx("bad");
      if (!reduced.matches) tray.animate([0, -12, 12, -7, 7, 0].map(x => ({ transform: `translateX(${x}px)` })), 300);
      return clear();
    }
    const now = starsOf(L, st);
    const pts = `+${points(L, word)}${golden(L, word) ? ", doubled" : ""}`;
    const tip = open && res === "secret" && !st.tipped ? pay(hive ? 10 : 5, hive ? { flour: 2 } : {}) : "";
    if (tip) st.tipped = true;
    say(open && res === "secret" ? `${W}! ${hive ? "The special of the day" : "The bloom word"}! ${pts}${tip ? `, and ${tip}` : ""}` : res === "secret" ? `${W}! A secret word! ${pts}` : res === "bonus" ? `${W}! A bonus word. ${pts}` : `${W}! ${pts}`);
    sfx(now > before ? "star" : res === "secret" ? "secret" : "word");
    fresh = word; if (tab === "secret" && res !== "secret") tab = "all";
    paintList(); fresh = ""; paintStats(); clear();
    lastWord = performance.now() / 1000;
    if (progressOf(L, st) >= 1 && !st.won) return win();
    const opened = garden?.grow(st, lastWord) ?? -1;
    if (opened >= 0) { const b = scene.getBoundingClientRect(); burst(b.left + (flowerX(opened) / SW) * b.width, b.top + b.height * 0.5, { paper: 34, stars: 9, power: 0.6 }); }
    persist();
    if (L.kind === "list" && st.won && ALL.every(w => st.found.includes(w))) pause("Every word found!", [h("p", {}, "You found the whole list, secrets and all.")], [{ label: "Back to Town", kind: "green", run: leave(go.town) }, { label: "Keep Looking" }]);
  }
  function useHint() {
    const w = hint(L, st);
    if (!w) return say("No more hints to give. You can do it!");
    tab = "all"; fresh = w; paintList(); fresh = ""; paintStats(); persist(); sfx("tap");
    say(L.clues ? `${L.clues[w][1]}… it starts with ${w.slice(0, st.shown[w]).toUpperCase()}.` : isSecret(w) && !open ? `Psst: ${SECRETS[w].toLowerCase()}…` : `Try a ${w.length}-letter word starting ${w.slice(0, st.shown[w]).toUpperCase()}…`);
  }

  // ---- pop-ups stop the clock
  function pause(...[title, body, buttons]: [string, (Node | string)[], Parameters<typeof dialog>[2]]) { paused++; dialog(title, body, buttons, () => { paused--; }); }
  function help() {
    pause(saved ? "How to play" : L.title, [h("ul", {},
      h("li", {}, hive ? "Tap or type letters to spell a word, then press Submit." : "Tap, drag or type letters on the wheel to spell a word, then press Submit."),
      h("li", {}, hive ? `Every word needs the golden ${L.must!.toUpperCase()}. You can use a letter more than once. Words need 4 letters or more.` : "Each letter can be used once per word. Words need 3 letters or more."),
      L.center && h("li", {}, `The golden ${L.center.toUpperCase()} in the middle is optional, but every word that uses it scores double.`),
      h("li", {}, L.kind === "count" ? `Find any ${L.target} words to ${L.aim}.` : L.kind === "list" || hive ? `Fill all three stars to ${L.aim}.` : L.kind === "orders" ? `Each customer’s clue is one word. Solve them all to ${L.aim}.` : `Find the words that fit, in any order, to ${L.aim}.`),
      h("li", {}, hive ? "One special word uses all seven letters. It pays extra!" : L.kind === "count" ? "One bloom word uses every letter. It pays extra!" : L.chains ? "Each flower has three words. Every word is the one before it plus one new letter, and the last one makes it bloom." : L.kind === "list" ? "Secret words are worth the most. Their tab has clues." : "Other real words score bonus points too."),
      h("li", {}, "If the clock runs out you only lose the time bonus, so take your time."))], [{ label: "Got it", kind: "green" }]);
  }
  function settings() {
    pause("Paused", [h("div", { class: "wtBtns" }, musicToggle(), soundToggle())], [
      { label: "Resume", kind: "green" },
      { label: "Start Over", run: () => { const { won, tipped } = st; st = { ...freshState(L), won, tipped }; tab = "all"; picks = []; garden?.reset(st); persist(); paintAll(); say("A fresh start! " + L.goal); } },
      { label: "Main Menu", kind: "purple", run: leave(go.menu) },
      { label: "Solve (debug)", kind: "red", run: solve }]);
  }
  /** Debug: plays the puzzle by itself, quickly, so its ending can be shown. A key, or a tap on the wheel, takes back control. */
  let solving = 0;
  function solve() {
    if (st.won) { before = true; st = { ...freshState(L), won: false, tipped: st.tipped }; garden?.reset(st); } // already finished: run it again (nothing is paid twice)
    tab = "all"; picks = []; paintAll(); clearTimeout(solving);
    const words = ALL.filter(w => !st.found.includes(w)), special = (w: string) => isSecret(w) || allSeven(L, w);
    if (open || (L.kind === "list" && !L.chains)) words.sort((a, b) => +special(a) - +special(b)).splice(2, 0, ...words.splice(words.findIndex(special) >>> 0)); // show the special words off early
    const beat = Math.min(60, 4000 / words.join("").length + 20);
    const step = () => {
      solving = 0;
      if (!el.isConnected || st.won || showing) return;
      const word = words[0];
      if (!word) return;
      if (paused) { solving = window.setTimeout(step, 200); return; }
      if (picks.length < word.length) { const ch = word[picks.length]; add(order.findIndex((c, i) => c === ch && (hive || !picks.includes(i)))); solving = window.setTimeout(step, picks.length < word.length ? beat : beat + 90); }
      else { words.shift(); enter(); solving = window.setTimeout(step, 200); }
    };
    solving = window.setTimeout(step, 350);
  }
  const stopSolving = () => { if (solving) { clearTimeout(solving); solving = 0; clear(); } };
  function win() {
    const extra = timeBonus(st.left), next = quest?.steps[quest.steps.findIndex(x => x.level === L.id) + 1];
    st.won = true;
    let paid = "";
    if (L.pays) { const r = nextRestore(); if (finish(L.id)) paid = pay(L.pays.coins, L.pays.mat) + (r ? `. And look in town: ${r.name.replace(/^The/, "the")}!` : ""); }
    persist();
    if (quest && !next && !S.built.includes(quest.id)) { S.built.push(quest.id); pending.push(quest.id); paid = pay(quest.coins, quest.mat); }
    say(L.won[0]); garden?.grow(st, performance.now() / 1000);
    const replay = !!quest && S.built.includes(quest.id) && !pending.includes(quest.id);
    const on = L.next && go.next ? { label: L.next, kind: "green" as const, run: leave(go.next) } : next && !replay ? { label: next.label, kind: "green" as const, run: leave(() => go.level(next.level)) } : null;
    showOff(() => {
    eased = 1; if (plain) drawScene(sc, L.id, 1, performance.now() / 1000 + 9, open ? tally() : L.words.length, false, 9, extras()); // the finished picture, for the pop-up
    pause(L.won[0], [
      h("img", { class: "shot", src: plain ? scene.toDataURL("image/jpeg", 0.9) : `${base}art/bridge-done.jpg`, alt: L.won[1] }),
      h("div", { class: "winStars", html: starSvg("on").repeat(3) }), h("p", {}, L.won[1]),
      h("p", {}, `Score ${scoreOf(L, st).toLocaleString()} + ${extra.toLocaleString()} time bonus = ${(scoreOf(L, st) + extra).toLocaleString()}`),
      ...(paid ? [h("p", {}, `The town thanks you: ${paid}`)] : [])],
      [...(on ? [on] : []), { label: on ? "To Town" : "Back to Town", kind: on ? "blue" : "green", run: leave(go.town) }, ...(on ? [] : [{ label: "Find More Words" }])]);
    });
  }
  /** The big moment: the picture swings to the middle and grows, with confetti. A tap or a key skips to the pop-up. */
  function showOff(then: () => void) {
    sfx("win");
    if (reduced.matches) return then();
    const piece = plain ? scene : h("img", { class: "bDone", src: `${base}art/bridge-done.jpg`, alt: "" }), W = stage.offsetWidth, H = stage.offsetHeight;
    const veil = h("div", { class: "bVeil", onclick: () => showing?.() }), timers: number[] = [];
    stage.append(veil); if (!plain) stage.append(piece);
    const k = Math.min((W * 0.86) / piece.offsetWidth, (H * 0.74) / piece.offsetHeight, 2.1), x = W / 2 - piece.offsetLeft - piece.offsetWidth / 2, y = H * 0.46 - piece.offsetTop - piece.offsetHeight / 2;
    piece.classList.add("showing"); piece.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    if (!plain) piece.animate([[0.2, 0.05], [0.8, 1.35], [1.18, 0.8], [0.93, 1.1], [1.03, 0.97], [1, 1]].map(([a, b]) => ({ transform: `scale(${a * k}, ${b * k})` })), { duration: 900, easing: "ease-out" });
    const pop = (fx: number, power: number) => { const b = stage.getBoundingClientRect(); burst(b.left + b.width * fx, b.top + b.height * 0.5, { paper: 70, stars: 14, power }); sfx("star"); };
    timers.push(window.setTimeout(() => pop(0.5, 1.1), 450), window.setTimeout(() => pop(0.25, 0.9), 900), window.setTimeout(() => pop(0.75, 0.9), 1150), window.setTimeout(() => showing?.(), 2700));
    paused++;
    showing = (quit = false) => {
      showing = null; timers.forEach(clearTimeout); paused--;
      veil.remove(); piece.classList.remove("showing"); piece.style.transform = ""; if (!plain) piece.remove();
      if (!quit) then();
    };
  }

  // ---- input: tap wedges, or drag across them
  let dragging = false, over = ""; // the wedge under the pointer: act only on entering a new one
  const wedgeAt = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest(".bWheel [data-i]") as HTMLElement | null)?.dataset.i;
  wheel.addEventListener("pointerdown", e => {
    const i = wedgeAt(e); if (i == null) return;
    stopSolving();
    e.preventDefault(); dragging = true; over = i;
    if (hive) { add(+i); dragging = false; wheel.querySelector(`[data-i="${i}"]`)?.animate([{ transform: "scale(.93)" }, { transform: "none" }], 140); }
    else if (picks[picks.length - 1] === +i) undo(); else add(+i);
  });
  // Drags cross the middle to reach the far side, so the golden letter counts only if you rest or let go on it.
  const mid = L.center ? String(order.length - 1) : "";
  let rest = 0;
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const i = wedgeAt(e) ?? ""; if (i === over) return;
    over = i; clearTimeout(rest);
    if (i && i === mid) rest = window.setTimeout(() => add(+mid), 110); else if (i) add(+i);
  };
  const up = (e: PointerEvent) => {
    if (dragging && rest && over === mid && mid && e.type === "pointerup") add(+mid);
    clearTimeout(rest); rest = 0; dragging = false;
  };
  // a clicked button must not keep the focus, or Enter would press it again instead of submitting the word
  stage.addEventListener("mousedown", e => { if ((e.target as Element).closest("button")) e.preventDefault(); });
  function key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const on = document.activeElement as Element | null, k = e.key.toLowerCase();
    const focusI = on?.closest?.(".bWheel [data-i]")?.getAttribute("data-i");
    e.stopImmediatePropagation();
    if (showing) { e.preventDefault(); if (!e.repeat && ["escape", "enter", " "].includes(k)) showing(); return; }
    stopSolving();
    if (k === "escape") settings();
    else if (k === "backspace") undo();
    else if (k === " " && focusI != null) add(+focusI);
    else if (k === "enter" && (on === document.body || focusI != null || on === list)) enter();
    else if (/^[a-z]$/.test(k)) {
      const i = order.findIndex((c, n) => c === k && (hive || !picks.includes(n)));
      if (i >= 0) add(i); else say(order.includes(k) ? `You’ve used the ${k.toUpperCase()}.` : `There’s no ${k.toUpperCase()} on the wheel.`);
    } else return;
    e.preventDefault();
  }

  // ---- layout and clock
  function fit() {
    const tall = innerHeight > innerWidth * 1.05, W = tall ? 941 : 1671;
    // long phones get a longer stage, and the word list uses the extra room
    const H = tall ? Math.round(Math.max(1671, Math.min(2060, (W * innerHeight) / innerWidth))) : 941;
    const s = Math.min(innerWidth / W, innerHeight / H);
    el.classList.toggle("tall", tall);
    el.style.setProperty("--s", String(s)); el.style.setProperty("--H", H + "px");
  }
  const sc = scene.getContext("2d")!; sc.scale(2, 2);
  let raf = 0, eased = progressOf(L, st);
  const extras = () => ({ garden, plant: L.plant?.(progressOf(L, st)), cake: st.found.some(w => allSeven(L, w)) });
  const paintScene = (now: number) => {
    const t = now / 1000, goal = progressOf(L, st), gap = goal - eased;
    eased = Math.abs(gap) < 0.003 ? goal : eased + gap * 0.05;
    drawScene(sc, L.id, eased, t, tally(), eased !== goal, t - lastWord, extras());
    paintPortrait(giver, face, t, now < talkUntil);
    raf = requestAnimationFrame(paintScene);
  };
  if (plain) raf = requestAnimationFrame(paintScene);
  let last = performance.now();
  const timer = window.setInterval(() => {
    const n = performance.now(), dt = Math.min(1, (n - last) / 1000); last = n; // a sleeping tab doesn't burn the clock
    if (paused || document.hidden || st.won || st.left <= 0) return;
    st.left = Math.max(0, st.left - dt); paintTime();
    if (st.left === 0) { say("Time bonus is gone, but there’s no rush. Keep building!"); persist(); }
  }, 250);
  function leave(f: () => void) {
    return () => {
      showing?.(true); persist(); clearInterval(timer); clearTimeout(rest); cancelAnimationFrame(raf); el.remove();
      removeEventListener("resize", fit); removeEventListener("keydown", key); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("pagehide", persist);
      f();
    };
  }
  addEventListener("resize", fit); addEventListener("keydown", key); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("pagehide", persist);

  function paintAll() { paintWheel(); paintList(); paintStats(); paintTime(); }
  fit(); paintAll(); document.body.append(el);
  (document.activeElement as HTMLElement | null)?.blur?.();
  if (!saved) help();
}
