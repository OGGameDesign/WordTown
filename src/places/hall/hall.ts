// Town Hall: today's errands (one per open shop) and, soon, town projects to fund.
import { S } from "../../core/save";
import { h } from "../../ui/dom";
import type { PlaceCtx, PlaceView } from "../place";
import { floristOrder, floristStatus, orderText } from "../florist/florist";
import { bakeryStatus } from "../bakery/bakery";
import { MAT_ICON } from "../../quests/rewards";

export const ERRANDS = [
  { place: "florist", who: "Posy", text: () => `Grow ${orderText(floristOrder())} for ${floristOrder().who}`, status: floristStatus, pays: "40 🪙 + 3 🌸" },
  { place: "bakery", who: "Honey", text: () => "Bake the hive up to Golden", status: bakeryStatus, pays: "30 🪙 + 3 🌾" },
];

const SOON = [
  ["⛲", "A fountain for the square"], ["📰", "Open the Daily Quill"], ["🍵", "Open the Poet’s Teahouse"],
  ["🏮", "Lanterns along Main Street"], ["🌉", "Mend the old bridge"], ["🌱", "Clear the Community Garden"],
];

export function makeHall(ctx: PlaceCtx, go: (id: string) => void): PlaceView {
  const list = h("div", { class: "errands" }, ...ERRANDS.map(e => {
    const st = e.status(), done = st === "done";
    return h("button", { class: "errand" + (done ? " done" : ""), onclick: () => go(e.place) },
      h("span", { class: "check" }, done ? "✓" : "!"),
      h("span", { class: "txt" }, h("b", {}, e.who), " — ", e.text(), h("small", {}, done ? "Done for today" : st === "new" ? `Pays ${e.pays}` : `In progress: ${st}`)));
  }));
  const wallet = h("div", { class: "walletBig" }, `🪙 ${S.coins}`, ...Object.entries(S.mat).map(([k, n]) => ` ${MAT_ICON[k as keyof typeof MAT_ICON]} ${n}`));
  const projects = h("div", { class: "projects" }, ...SOON.map(([i, t]) => h("div", { class: "project soon" }, h("span", { class: "pi" }, i), t, h("small", {}, "Coming soon"))));
  const doneN = ERRANDS.filter(e => e.status() === "done").length;
  ctx.say(doneN === ERRANDS.length ? "Every errand done! The town is buzzing. Same time tomorrow?" : doneN ? "Wonderful progress. There’s still more on the board!" : "Good morning! Here’s what the town needs today.");
  const body = h("div", { class: "hall split" },
    h("div", { class: "card" }, h("h3", {}, "Today’s errands"), list, h("p", { class: "muted small" }, "New errands every morning. ", S.streak.count > 1 ? `🔥 ${S.streak.count}-day streak!` : "")),
    h("div", { class: "card" }, h("h3", {}, "Town projects"), wallet, h("p", { class: "muted small" }, "Save your coins and materials. Projects you fund stay in town for good."), projects),
  );
  return { body };
}
