// Town Hall: the mayor's board, with today's quests, the story quests and what the storm broke.
import { S } from "../../core/save";
import { h } from "../../ui/dom";
import { gameIcon, GAMES, type GameId } from "../../ui/games";
import { gameOf, levelById } from "../level/levels";
import type { PlaceCtx, PlaceView } from "../place";
import { floristOrder, floristStatus, orderText } from "../florist/florist";
import { bakeryStatus } from "../bakery/bakery";
import { MAT_ICON } from "../../quests/rewards";
import { nextRestore, RESTORES } from "../../quests/restore";
import { DAILIES, dailyOrder, dailyState, type DailyId } from "../../quests/daily";
import { nextStep, QUESTS, questState } from "../../quests/story";

const TEXT: Record<DailyId, () => string> = {
  florist: () => `Grow ${orderText(floristOrder())} for ${floristOrder().who}`, bakery: () => "Bake enough words to fill the shelves", crossword: () => "Solve today’s crossword",
};
const STATUS: Partial<Record<DailyId, () => string>> = { florist: floristStatus, bakery: bakeryStatus };

/** go("daily:bakery") or go("quest:cafe") */
export function makeHall(ctx: PlaceCtx, go: (what: string) => void): PlaceView {
  const order = dailyOrder(), doneN = order.filter(id => dailyState(id) === "done").length;
  const item = (state: string, title: string, text: string, small: string, game: GameId, run: () => void) =>
    h("button", { class: `errand ${state}`, disabled: state === "locked", onclick: run }, h("span", { class: "check" }, state === "done" ? "✓" : state === "locked" ? "🔒" : "!"), h("span", { class: "txt" }, h("b", {}, title), " — ", text, h("small", {}, `${GAMES[game].name} · ${small}`)), gameIcon(game));
  const daily = order.map(id => {
    const d = DAILIES[id], st = dailyState(id), now = STATUS[id]?.();
    return item(st, d.who, TEXT[id](), st === "done" ? "Done for today" : st === "locked" ? `Unlocks after ${DAILIES[order[0]].name}` : now && now !== "new" ? `In progress: ${now}` : `Pays ${d.pays}`, d.game, () => go("daily:" + id));
  });
  const story = QUESTS.map(q => {
    const st = questState(q);
    return item(st, `${q.icon} ${q.name}`, st === "done" ? q.thanks : nextStep(q).label, st === "done" ? "Done. Play again" : st === "locked" ? `Unlocks after ${QUESTS.find(x => x.id === q.needs)!.name}` : `Pays ${q.coins} 🪙`, gameOf(levelById(nextStep(q).level)), () => go("quest:" + q.id));
  });
  const next = nextRestore(), mended = RESTORES.filter(r => S.built.includes(r.id)).length;
  const repairs = h("div", { class: "repairs" }, ...RESTORES.map(r => {
    const done = S.built.includes(r.id);
    return h("span", { class: "repair" + (done ? " done" : r === next ? " next" : "") }, `${done ? "✓" : r.icon} ${r.name.replace(/^The /, "")}`);
  }));
  const wallet = h("div", { class: "walletBig" }, `🪙 ${S.coins}`, ...Object.entries(S.mat).map(([k, n]) => ` ${MAT_ICON[k as keyof typeof MAT_ICON]} ${n}`));
  ctx.say(doneN === 3 ? "Every quest done today! The town is buzzing. Same time tomorrow?" : doneN ? "Wonderful! That opened up two more for today." : "Good morning! Start with the first one, and two more will open up.");
  return { body: h("div", { class: "hall split" },
    h("div", { class: "card" }, h("h3", {}, `Today’s quests (${doneN}/3)`), h("div", { class: "errands" }, ...daily),
      h("p", { class: "muted small" }, "New quests every morning. ", S.streak.count > 1 ? `🔥 ${S.streak.count}-day streak!` : ""),
      h("h3", {}, `Storm repairs (${mended}/${RESTORES.length})`), h("p", { class: "muted small" }, next ? `Finish a daily quest to bring back ${next.name.replace(/^The/, "the")}.` : "Everything the storm broke is back!"), repairs),
    h("div", { class: "card" }, h("h3", {}, "Story quests"), h("div", { class: "errands" }, ...story), wallet)) };
}
