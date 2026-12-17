// The wooden pop-up used by the menu and the painted puzzles.
import { h } from "./dom";
import { S, save } from "../core/save";
import { sfx } from "./sfx";
export interface DialogButton { label: string; kind?: "green" | "blue" | "purple" | "red"; run?: () => void }

/** Opens a pop-up. Escape, or a button, closes it; `closed` runs either way, before the button's action. */
export function dialog(title: string, body: (Node | string)[], buttons: DialogButton[], closed?: () => void) {
  const back = document.activeElement as HTMLElement | null;
  const close = () => { if (!el.isConnected) return; el.remove(); removeEventListener("keydown", key, true); if (back?.isConnected) back.focus(); closed?.(); };
  const row = h("div", { class: "wtBtns" }, ...buttons.map(b => h("button", { class: `gloss ${b.kind || "blue"}`, onclick: () => { close(); b.run?.(); } }, b.label)));
  const el = h("div", { class: "wtDialog", role: "dialog", "aria-modal": "true", "aria-label": title }, h("div", { class: "wtCard" }, h("h2", {}, title), ...body, row));
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation(); // nothing behind the pop-up should hear keys
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") {
      const f = [...el.querySelectorAll<HTMLElement>("button, input")], i = f.indexOf(document.activeElement as HTMLElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  };
  addEventListener("keydown", key, true);
  document.body.append(el);
  row.querySelector("button")?.focus();
  return close;
}

export function soundToggle() {
  const b = h("button", { class: "gloss purple", onclick: () => { S.settings.sound = !S.settings.sound; save(); paint(); sfx("tap"); } });
  const paint = () => { b.textContent = `Sound: ${S.settings.sound ? "On" : "Off"}`; b.setAttribute("aria-pressed", String(S.settings.sound)); };
  paint();
  return b;
}
