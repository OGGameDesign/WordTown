// The quest list at the side of the town: what is open now, and who to see about it.
import { h } from "./dom";
import { DAILIES, dailyOrder, dailyState, type DailyId } from "../quests/daily";
import { levelDone, nextStep, QUESTS, questState } from "../quests/story";
import { villager } from "../people/villagers";
import { gameOf, levelById } from "../places/level/levels";
import { gameIcon, GAMES, type GameId } from "./games";

let box: HTMLElement | null = null, open = innerWidth >= 760, go: (villagerId: string) => void = () => {};
export function mountTracker(find: (villagerId: string) => void) {
  go = find;
  box = h("aside", { class: "tracker", "aria-label": "Quests" });
  document.body.append(box);
  paintTracker();
}
export function paintTracker() {
  if (!box) return;
  const row = (who: string, icon: string, name: string, sub: string, state: string, kind: string, game?: GameId) =>
    h("button", { class: `tq ${kind} ${state}`, disabled: state === "done", onclick: () => go(who) }, h("span", { class: "ti", "aria-hidden": "true" }, state === "done" ? "✓" : state === "locked" ? "🔒" : icon), h("span", {}, h("b", {}, name), h("small", {}, game && gameIcon(game), sub)));
  const order = dailyOrder(), first = DAILIES[order[0]];
  const story = QUESTS.filter(q => questState(q) !== "done").map(q => {
    const st = questState(q), n = q.steps.filter(s => levelDone(s.level)).length;
    return row(q.giver, q.icon, q.name, st === "locked" ? `First: ${QUESTS.find(x => x.id === q.needs)!.name}` : `${GAMES[gameOf(levelById(nextStep(q).level))].name} · ${villager(q.giver).name}${q.steps.length > 1 ? ` ${n}/${q.steps.length}` : ""}`, st, "story", st === "open" ? gameOf(levelById(nextStep(q).level)) : undefined);
  });
  const daily = order.map((id: DailyId) => { const d = DAILIES[id], st = dailyState(id); return row(d.giver, d.icon, d.name, st === "done" ? "Done for today" : st === "locked" ? `First: ${first.name}` : `${GAMES[d.game].name} · ${d.who}`, st, "daily", st === "open" ? d.game : undefined); });
  const ready = box.ownerDocument && [...QUESTS.map(questState), ...order.map(dailyState)].filter(s => s === "open").length;
  box.replaceChildren(
    h("button", { class: "tHead", "aria-expanded": String(open), onclick: () => { open = !open; paintTracker(); } }, "Quests", h("span", { class: "tCount" }, String(ready)), h("i", { "aria-hidden": "true" }, open ? "▾" : "▸")),
    ...(open ? [h("div", { class: "tList" }, h("h4", {}, "Today"), ...daily, ...(story.length ? [h("h4", {}, "Story"), ...story] : []))] : []));
}
