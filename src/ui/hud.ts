// The bar along the top of the town: name, date, wallet, streak; and the dialogue box for villagers.
import { now } from "../core/date";
import { on } from "../core/events";
import { S, save } from "../core/save";
import { paintPortrait, type Villager } from "../people/villagers";
import { MAT_ICON } from "../quests/rewards";
import { h } from "./dom";
import { muteButton } from "./music";
import { gameCard, type GameId } from "./games";

let held = 0, showWallet = (_bump?: boolean) => {};
/** keep just-earned coins out of the count until they fly in */
export const holdCoins = (n: number) => { held += n; showWallet(); };
export const landCoins = (n: number) => { held = Math.max(0, held - n); showWallet(true); };
export const coinPill = () => document.querySelector(".hud .coins");
export function mountHud() {
  const wallet = h("div", { class: "wallet" });
  const date = now().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const bar = h("header", { class: "hud" },
    h("button", { class: "brand", title: "Main menu", "aria-label": `WordTown, ${date}. Main menu`, onclick: () => dispatchEvent(new Event("wt:menu")) }, h("b", {}, "WordTown"), h("small", {}, date)), h("div", { class: "hudRight" }, wallet, muteButton()));
  const paint = (bump = false) => {
    wallet.innerHTML = "";
    wallet.append(h("span", { class: `pill coins${bump ? " bump" : ""}`, title: "Coins" }, h("i", { class: "coin", "aria-hidden": "true" }), String(S.coins - held)));
    for (const [k, n] of Object.entries(S.mat)) if (n) wallet.append(h("span", { class: "pill", title: k }, `${MAT_ICON[k as keyof typeof MAT_ICON]} ${n}`));
    if (S.streak.count > 1) wallet.append(h("span", { class: "pill", title: "Daily streak" }, `🔥 ${S.streak.count}`));
  };
  showWallet = paint; paint(); on("wallet", () => paint());
  document.body.append(bar);
  return bar;
}

let dlg: HTMLElement | null = null, dlgRaf = 0;
export function talk(v: Villager, lines: string[], actions: { label: string; run: () => void; game?: GameId; note?: string }[] = []) {
  closeTalk();
  let i = 0;
  const cv = h("canvas", { class: "portrait" }) as HTMLCanvasElement; cv.width = cv.height = 160;
  const text = h("p", {});
  const btns = h("div", { class: "row" }), cards = h("div", { class: "gCards" });
  dlg = h("div", { class: "talk", role: "dialog", "aria-label": v.name }, cv, h("div", { class: "talkBody" }, h("b", {}, v.name), text, cards, btns));
  let t0 = 0, shown = 0;
  const show = () => {
    text.textContent = ""; shown = 0; t0 = performance.now();
    btns.innerHTML = "";
    const last = i >= lines.length - 1;
    cards.replaceChildren(...(last ? actions.filter(a => a.game).map(a => gameCard(a.game!, a.note)) : []));
    if (!last) btns.append(h("button", { class: "btn primary", onclick: () => { i++; show(); } }, "Next ▸"));
    else { for (const a of actions) btns.append(h("button", { class: "btn primary", onclick: () => { closeTalk(); a.run(); } }, a.label)); btns.append(h("button", { class: "btn ghost", onclick: closeTalk }, actions.length ? "Later" : "Bye!")); }
    (btns.firstChild as HTMLElement)?.focus();
  };
  const tick = (n: number) => {
    const L = lines[i], k = Math.min(L.length, Math.floor((n - t0) / 22));
    if (k !== shown) { shown = k; text.textContent = L.slice(0, k); }
    paintPortrait(cv, v, n / 1000, k < L.length);
    dlgRaf = requestAnimationFrame(tick);
  };
  dlg.addEventListener("click", e => { if ((e.target as HTMLElement).tagName !== "BUTTON") { t0 = -1e9; } });
  document.body.append(dlg); show(); dlgRaf = requestAnimationFrame(tick);
}
export function closeTalk() { if (dlg) { cancelAnimationFrame(dlgRaf); dlg.remove(); dlg = null; } }
export const talking = () => !!dlg;
export const markIntro = () => { S.intro = true; save(); };
