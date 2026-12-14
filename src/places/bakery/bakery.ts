// Honey's Bakery: a hive of seven letters. Every word needs the middle letter, letters may repeat, words are
// 4+ letters. Each word bakes a pastry for the display case; a word using all seven is the special of the day.
import { dayKey } from "../../core/date";
import { hash } from "../../core/rng";
import { save } from "../../core/save";
import { hiveDay, hiveScore, HIVE_RANKS } from "../../words/generators/hive";
import { isValid } from "../../words/dict";
import { finish, pay, progress } from "../../quests/rewards";
import { floatUp, h, toast } from "../../ui/dom";
import type { PlaceCtx, PlaceView } from "../place";

const PASTRY = ["🥐", "🥖", "🍞", "🧁", "🥧", "🍪", "🥨", "🍩", "🥯", "🍰"];
export const GOAL_RANK = 4; // "Golden": finishing the bakery for the day

export function makeBakery(ctx: PlaceCtx): PlaceView {
  const day = dayKey(), hv = hiveDay(day), P = progress("bakery");
  const letters = hv.center + hv.outer.join("");
  let outer = [...hv.outer], typed = "";
  const score = () => P.found.reduce((a, w) => a + hiveScore(w, letters), 0);
  const rankOf = (s: number) => { let r = 0; HIVE_RANKS.forEach(([, f], i) => { if (s >= Math.round(f * hv.maxScore)) r = i; }); return r; };

  const input = h("div", { class: "hiveInput", "aria-live": "polite" });
  const hive = h("div", { class: "hive", role: "group", "aria-label": "Letters" });
  const rankEl = h("div", { class: "rank" });
  const caseEl = h("div", { class: "case" });
  const special = h("div", { class: "special" });
  const words = h("div", { class: "chips" });
  const del = h("button", { class: "btn ghost", onclick: () => { typed = typed.slice(0, -1); draw(); } }, "Delete");
  const shuf = h("button", { class: "btn ghost round", title: "Shuffle", onclick: () => { outer = outer.sort(() => Math.random() - 0.5); drawHive(); } }, "⟳");
  const enter = h("button", { class: "btn primary", onclick: submit }, "Enter");
  const body = h("div", { class: "bakery split" },
    h("div", { class: "card caseCard" }, h("h3", {}, "The display case"), rankEl, caseEl, special),
    h("div", { class: "card hiveCard" }, input, hive, h("div", { class: "row" }, del, shuf, enter), h("h4", {}, "Words baked"), words),
  );

  function drawHive() {
    hive.innerHTML = "";
    const pos = [[0, 0], [0, -1], [0.866, -0.5], [0.866, 0.5], [0, 1], [-0.866, 0.5], [-0.866, -0.5]];
    [hv.center, ...outer].forEach((ch, i) => {
      const b = h("button", { class: "hex" + (i === 0 ? " center" : ""), "aria-label": ch, onclick: () => { typed += ch; draw(); } }, ch);
      b.style.left = 50 + pos[i][0] * 33 + "%"; b.style.top = 50 + pos[i][1] * 33 + "%";
      hive.append(b);
    });
  }

  function draw() {
    input.innerHTML = typed ? [...typed].map(c => `<span class="${c === hv.center ? "c" : letters.includes(c) ? "" : "x"}">${c}</span>`).join("") : `<span class="hint">Type or tap letters</span>`;
    const s = score(), r = rankOf(s);
    const nextF = HIVE_RANKS[r + 1]?.[1];
    rankEl.innerHTML = `<div class="rankRow">${HIVE_RANKS.map(([n], i) => `<i class="${i <= r ? "on" : ""} ${i === GOAL_RANK ? "goal" : ""}" title="${n}"></i>`).join("")}</div>
      <b>${HIVE_RANKS[r][0]}</b> · ${s} pts${nextF != null ? ` · ${Math.round(nextF * hv.maxScore) - s} to ${HIVE_RANKS[r + 1][0]}` : ""}`;
    caseEl.innerHTML = P.found.map(w => `<span title="${w}">${hv.pangrams.includes(w) || (new Set(w).size === 7) ? "🎂" : PASTRY[hash(w) % PASTRY.length]}</span>`).join("") || `<span class="muted">Empty… for now.</span>`;
    const gotPan = P.found.filter(w => new Set(w).size === 7).length;
    special.innerHTML = `🎂 Special of the day: <b>${gotPan ? "baked!" : "not yet"}</b> <small class="muted">(${hv.pangrams.length} word${hv.pangrams.length > 1 ? "s use" : " uses"} all seven letters)</small>`;
    words.innerHTML = [...P.found].sort().map(w => `<span class="chip${new Set(w).size === 7 ? " star" : ""}">${w}</span>`).join("");
  }

  function bad(msg: string) { input.classList.remove("bad"); void input.offsetWidth; input.classList.add("bad"); toast(msg, "bad"); }

  function submit() {
    const w = typed.toLowerCase(); typed = "";
    if (!w) return;
    if (w.length < 4) { bad("Too short: 4 letters or more"); draw(); return; }
    if (!w.includes(hv.center.toLowerCase())) { bad(`Every word needs ${hv.center}`); draw(); return; }
    if ([...w].some(c => !letters.toLowerCase().includes(c))) { bad("Only today’s letters"); draw(); return; }
    if (P.found.includes(w)) { bad("Already baked"); draw(); return; }
    if (!hv.words.includes(w) || !isValid(w)) { bad("Not in Honey’s recipe book"); draw(); return; }
    const before = rankOf(score());
    P.found.push(w); save();
    const pts = hiveScore(w, letters), pan = new Set(w).size === 7;
    floatUp(input, `+${pts}`, pan ? "gold" : "");
    if (pan) { const l = pay(10, { flour: 2 }); ctx.say(`The special of the day! “${w.toUpperCase()}” is going right in the window.`); toast(`Special of the day! ${l}`, "good"); }
    else if (w.length >= 7) ctx.say("A long one! That’s a whole loaf.");
    const after = rankOf(score());
    if (after > before) {
      ctx.say(after >= GOAL_RANK && before < GOAL_RANK ? "Golden! The whole town can smell it. Thank you!" : `Ooh, you’re ${HIVE_RANKS[after][0]} now!`);
      if (after >= GOAL_RANK && before < GOAL_RANK && finish("bakery")) toast(pay(30, { flour: 3 }), "good");
    }
    draw();
  }

  drawHive(); draw();
  return {
    body,
    key: e => {
      if (e.key === "Enter") { submit(); return true; }
      if (e.key === "Backspace") { typed = typed.slice(0, -1); draw(); return true; }
      if (e.key === " ") { shuf.click(); return true; }
      if (/^[a-z]$/i.test(e.key)) { typed += e.key.toUpperCase(); draw(); return true; }
      return false;
    },
  };
}

export const bakeryStatus = () => {
  const P = progress("bakery");
  return P.done ? "done" : P.found.length ? `${P.found.length} words` : "new";
};
