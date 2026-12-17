// The main menu: the painted title picture with the game's buttons on it.
import "./menu.css";
import { S } from "../core/save";
import { h } from "../ui/dom";
import { dialog, soundToggle } from "../ui/dialog";
import { sfx } from "../ui/sfx";
import { musicToggle, muteButton } from "../ui/music";
import { enliven } from "./living";

const GEAR = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><g fill="currentColor">${[0, 45, 90, 135].map(a => `<rect x="-2.3" y="-10.6" width="4.6" height="21.2" rx="1.4" transform="rotate(${a})"/>`).join("")}</g><circle r="5.6" fill="none" stroke="currentColor" stroke-width="4.4"/><circle r="3.3" fill="#2a6fd0"/></svg>`;

/** `town` goes on with the saved game; `restart` wipes it and begins again */
export function openMenu(town: () => void, restart: () => void) {
  const settings = () => dialog("Settings", [h("div", { class: "wtBtns" }, musicToggle(), soundToggle()), h("hr", {}),
    h("p", {}, "Want to play the story again from the beginning?"),
    h("div", { class: "wtBtns" }, h("button", { class: "gloss red", onclick: () => { close(); sure(); } }, "Reset Progress"))], [{ label: "Done", kind: "green" }]);
  let close = () => {};
  const open = () => { sfx("tap"); close = settings(); };
  const sure = () => dialog("Reset everything?", [h("p", {}, "The town goes back to how the storm left it. Your quests, coins, flowers and repairs will be gone for good.")],
    [{ label: "Keep My Town", kind: "green", run: open }, { label: "Reset and Restart", kind: "red", run: () => { el.remove(); restart(); } }]);
  const art = `${import.meta.env.BASE_URL}art/title.jpg`;
  const pic = h("img", { class: "menuArt", src: art, alt: "WordTown. The mayor, a builder and a cat beside a broken stone bridge." }) as HTMLImageElement;
  const main = h("button", { class: "gloss green big", onclick: () => { sfx("tap"); el.remove(); town(); } }, S.intro ? "Continue" : "Play");
  const el = h("main", { class: "menu" },
    h("div", { class: "menuBack", style: `background-image:url(${art});--pave:url(${import.meta.env.BASE_URL}art/paving.jpg)` }),
    pic,
    h("nav", { class: "menuNav", "aria-label": "Main menu" },
      main),
    h("div", { class: "menuTop" }, muteButton(), h("button", { class: "round", "aria-label": "Settings", title: "Settings", onclick: open, html: GEAR })));
  document.body.append(el);
  void enliven(pic, `${import.meta.env.BASE_URL}art/title-mask.png`);
  main.focus({ preventScroll: true });
}
