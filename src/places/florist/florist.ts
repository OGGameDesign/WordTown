// Posy's Florist: Karma Garden in town. Three wheels a day (The Seed, The Growth, The Bloom) grow one flower.
// Finishing each round earns a tool (color, size, petals). When it blooms, style it to fill today's order,
// then put it in the shop window. The flower is kept (and later planted in the Community Garden).
import { dayKey } from "../../core/date";
import { pick, seeded } from "../../core/rng";
import { S, save, type FlowerCfg } from "../../core/save";
import { floristDay, type WheelPuzzle } from "../../words/generators/wheel";
import { isValid } from "../../words/dict";
import { finish, pay, progress } from "../../quests/rewards";
import { floatUp, h, toast } from "../../ui/dom";
import { Wheel } from "../../ui/Wheel";
import type { PlaceCtx, PlaceView } from "../place";
import { GRADS, PALS, plantSVG, petalPath, SHAPES, SPECIES, TOOLICON, TOOLS, type ToolId } from "./flower";

const ROUND_NAMES = ["The Seed", "The Growth", "The Bloom"];
const CUSTOMERS = ["Pip", "Biscuit", "Mayor Bramble", "Quill", "Saffron", "Moss", "Honey"];

interface FloristState {
  round: number; // 0..2, 3 when bloomed
  found: string[][];
  tools: Record<ToolId, number>;
  cfg: FlowerCfg;
  sp: string;
  kept?: boolean;
}

/** today's order: a color and (sometimes) a petal shape */
export function floristOrder(day = dayKey()) {
  const r = seeded(day, "florist-order");
  const unlocked = SPECIES.filter(s => S.flowers.length >= s.need);
  const sp = pick(r, unlocked);
  const pal = Math.floor(r() * PALS.length);
  const shape = r() < 0.5 ? Math.floor(r() * SHAPES.length) : -1;
  return { who: pick(r, CUSTOMERS), sp: sp.id, pal, shape };
}
export const orderText = (o: ReturnType<typeof floristOrder>) =>
  `${/^[aeiou]/i.test(PALS[o.pal][0]) ? "an" : "a"} ${PALS[o.pal][0].toLowerCase()} ${SPECIES.find(s => s.id === o.sp)!.name.toLowerCase()}${o.shape >= 0 ? ` with ${SHAPES[o.shape].toLowerCase()} petals` : ""}`;

export function makeFlorist(ctx: PlaceCtx): PlaceView {
  const day = dayKey(), rounds = floristDay(day), order = floristOrder(day);
  const P = progress("florist");
  const st: FloristState = (P.extra as any)?.st ?? {
    round: 0, found: [[], [], []], tools: { can: 0, fert: 0, food: 0 },
    sp: order.sp, cfg: { ...SPECIES.find(s => s.id === order.sp)!.cfg },
  };
  const persist = () => { P.extra = { st }; P.found = st.found.flat(); save(); };
  const R = () => rounds[Math.min(st.round, 2)];
  const growth = () => (st.round >= 3 ? 1 : (st.round + Math.min(1, st.found[st.round].length / R().target)) / 3);

  // ---- left: the pot, the order, the tools
  const orderCard = h("div", { class: "order" }, h("b", {}, "Today’s order"), h("span", {}, `${order.who} would love ${orderText(order)}.`));
  const stage = h("div", { class: "stage" });
  const bar = h("div", { class: "bar" }, h("i"));
  const barLabel = h("div", { class: "barLabel" });
  const tools = h("div", { class: "tools" });
  const keepBtn = h("button", { class: "btn primary", onclick: keep }, "Put it in the shop window");
  const left = h("div", { class: "card potCard" }, orderCard, stage, barLabel, bar, tools, keepBtn);

  // ---- right: the wheel and found words
  const roundTitle = h("h3", { class: "roundTitle" });
  const wheel = new Wheel({ letters: [...R().letters], onWord: submit });
  const words = h("div", { class: "words" });
  const nextBtn = h("button", { class: "btn primary", onclick: nextRound });
  const right = h("div", { class: "card wheelCard" }, roundTitle, wheel.el, nextBtn, words);

  const body = h("div", { class: "florist split" }, left, right);

  function render() {
    stage.innerHTML = plantSVG(st.sp, st.cfg, growth());
    const done = st.round >= 3;
    const p = done ? 1 : Math.min(1, st.found[st.round].length / R().target);
    (bar.firstChild as HTMLElement).style.width = p * 100 + "%";
    barLabel.textContent = done ? "In full bloom" : `${ROUND_NAMES[st.round]} · ${st.found[st.round].length}/${R().target} words`;
    tools.innerHTML = "";
    for (const t of TOOLS) {
      const n = st.tools[t.id];
      tools.append(h("button", { class: "tool", disabled: !n || !!st.kept, title: t.sub, onclick: () => openTool(t.id) },
        n ? h("span", { class: "n" }, String(n)) : null, h("span", { class: "ico", html: TOOLICON[t.id] }), t.name, h("small", {}, t.what)));
    }
    keepBtn.hidden = !done || !!st.kept;
    const left = Object.values(st.tools).reduce((x, y) => x + y, 0);
    keepBtn.textContent = left ? `Put it in the window (${left} tool${left > 1 ? "s" : ""} unused)` : "Put it in the shop window";
    roundTitle.textContent = done ? (st.kept ? "In the window!" : "It bloomed!") : `${ROUND_NAMES[st.round]} — letters for today`;
    wheel.el.hidden = done;
    const roundDone = !done && st.found[st.round].length >= R().target;
    nextBtn.hidden = !roundDone;
    nextBtn.textContent = st.round < 2 ? `Next: ${ROUND_NAMES[st.round + 1]} →` : "Let it bloom ✿";
    words.innerHTML = "";
    st.found.forEach((f, i) => {
      if (!f.length && i !== st.round) return;
      words.append(h("div", { class: "wordGroup" }, h("small", {}, ROUND_NAMES[i]),
        h("div", { class: "chips" }, ...f.map(w => h("span", { class: "chip" + (w === rounds[i].root ? " star" : "") }, w)))));
    });
    if (st.kept) orderCard.classList.add("filled");
  }

  function submit(w: string) {
    const word = w.toLowerCase(), r = R(), f = st.found[st.round];
    if (st.round >= 3) return;
    if (f.includes(word)) { wheel.shake(); toast("Already found"); return; }
    if (!r.words.includes(word) || !isValid(word)) { wheel.shake(); toast("Not in Posy’s dictionary", "bad"); return; }
    f.push(word); persist();
    if (word === r.root) { floatUp(wheel.current, "Bloom word! +5 🪙", "gold"); pay(5); ctx.say("Ooh, that one uses every letter! The petals are tingling."); }
    else floatUp(wheel.current, "+1");
    if (f.length === r.target) {
      const t = TOOLS[st.round]; st.tools[t.id]++; persist();
      ctx.say(st.round < 2 ? `That’s enough for ${ROUND_NAMES[st.round].toLowerCase()}! Here, take my ${t.name.toLowerCase()}.` : `It’s ready to bloom! And here’s some ${t.name.toLowerCase()}.`);
      toast(`You got the ${t.name}!`, "good");
    }
    render();
  }

  function nextRound() {
    st.round++; persist();
    if (st.round < 3) { wheel.setLetters([...R().letters]); ctx.say(st.round === 1 ? "Look, a stem! Keep going." : "Buds! Almost there."); }
    else ctx.say("It bloomed! Use your tools to make it just right for the order.");
    render();
  }

  function keep() {
    if (st.kept) return;
    st.kept = true;
    S.flowers.push({ sp: st.sp, cfg: { ...st.cfg }, day, words: st.found.flat().length });
    const matched = st.cfg.pal === order.pal && (order.shape < 0 || st.cfg.shape === order.shape);
    persist(); finish("florist");
    const line = pay(40 + (matched ? 20 : 0), { petals: 3 + (matched ? 2 : 0) });
    ctx.say(matched ? `Perfect! That’s exactly what ${order.who} wanted. Thank you!` : `It’s lovely! Not quite the order, but ${order.who} will smile anyway.`);
    toast(line, "good");
    render();
  }

  // ---- tool modal (Karma Garden's)
  function openTool(id: ToolId) {
    if (!st.tools[id]) return;
    const t = TOOLS.find(x => x.id === id)!;
    let draft = { ...st.cfg };
    const prev = h("div", { class: "toolPrev" }), opts = h("div", { class: "toolOpts" });
    const paint = () => {
      prev.innerHTML = plantSVG(st.sp, draft, 1);
      let s = "";
      if (id === "can") s = `<h4>Palette</h4><div class="opts">${PALS.map((p, i) => `<button class="sw" data-k="pal" data-v="${i}" aria-pressed="${draft.pal === i}" aria-label="${p[0]}" title="${p[0]}" style="background:radial-gradient(${p[3]},${p[1]} 60%,${p[2]})"></button>`).join("")}</div><h4>Gradient</h4><div class="opts">${GRADS.map((g, i) => `<button class="chip" data-k="grad" data-v="${i}" aria-pressed="${draft.grad === i}">${g}</button>`).join("")}</div>`;
      if (id === "fert") s = `<label class="rng">Bloom size<input type="range" min="0.75" max="1.35" step="0.05" value="${draft.size}" data-k="size"></label>` + (st.sp === "petunia" || st.sp === "azalea" ? `<label class="rng">Fullness<input type="range" min="1" max="2" step="1" value="${Math.min(draft.layers, 2)}" data-k="layers"></label>` : `<label class="rng">Fullness (${draft.count} petals)<input type="range" min="5" max="18" step="1" value="${draft.count}" data-k="count"></label>`);
      if (id === "food") s = `<h4>Petal shape</h4><div class="opts">${SHAPES.map((sh, i) => `<button class="chip" data-k="shape" data-v="${i}" aria-pressed="${draft.shape === i}"><svg viewBox="-14 -30 28 32" width="18" height="20"><path d="${petalPath(i, 9, 26)}" fill="${PALS[draft.pal][1]}"/></svg>${sh}</button>`).join("")}</div><h4>Layers</h4><div class="opts">${[1, 2, 3].map(n => `<button class="chip" data-k="layers" data-v="${n}" aria-pressed="${draft.layers === n}">${n} layer${n > 1 ? "s" : ""}</button>`).join("")}</div>`;
      opts.innerHTML = s;
    };
    opts.addEventListener("click", e => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-v]"); if (!b) return; (draft as any)[b.dataset.k!] = +b.dataset.v!; paint(); });
    opts.addEventListener("input", e => { const i = e.target as HTMLInputElement; if (!i.dataset.k) return; (draft as any)[i.dataset.k] = +i.value; prev.innerHTML = plantSVG(st.sp, draft, 1); });
    const close = () => m.remove();
    const m = h("div", { class: "modal", onclick: (e: Event) => { if (e.target === m) close(); } },
      h("div", { class: "card modalCard" }, h("h3", {}, `${t.name} — ${t.what}`), h("p", { class: "muted" }, t.sub),
        h("div", { class: "toolGrid" }, prev, opts),
        h("div", { class: "row" }, h("button", { class: "btn ghost", onclick: close }, "Cancel"),
          h("button", { class: "btn primary", onclick: () => { st.cfg = draft; st.tools[id]--; persist(); close(); render(); ctx.say(st.round >= 3 ? "Ooh, I like it!" : "Applied! You’ll see it when it blooms."); } }, "Use it"))));
    paint(); document.body.append(m);
  }

  render();
  if (st.kept) ctx.say("Thank you for today’s flower! Come back tomorrow for a new order.");
  return { body, key: e => (document.querySelector(".modal") ? false : wheel.key(e)) };
}

export const floristStatus = () => {
  const P = progress("florist"), st = (P.extra as any)?.st as FloristState | undefined;
  return st?.kept ? "done" : st ? `${ROUND_NAMES[Math.min(st.round, 2)]}` : "new";
};
export type { WheelPuzzle };
