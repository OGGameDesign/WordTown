// A place you step into from the town: its keeper in the header with something to say, the puzzle below.
import { paintPortrait, villager } from "../people/villagers";
import { h } from "../ui/dom";

export interface PlaceView {
  body: HTMLElement;
  key?: (e: KeyboardEvent) => boolean;
  leave?: () => void;
}
export interface PlaceCtx {
  say: (line: string) => void;
  close: () => void;
}
export type PlaceMaker = (ctx: PlaceCtx) => PlaceView;

let current: { el: HTMLElement; view: PlaceView; raf: number } | null = null;

export function openPlace(opts: { id: string; title: string; keeper: string; line: string; theme: string; make: PlaceMaker; onClose: () => void }) {
  closePlace();
  const v = villager(opts.keeper);
  const cv = h("canvas", { class: "portrait", "aria-hidden": "true" }) as HTMLCanvasElement;
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = 88 * dpr;
  const speech = h("p", { class: "speech" });
  const back = h("button", { class: "btn back", "aria-label": "Back to town", onclick: () => { closePlace(); opts.onClose(); } }, "← Town");
  const el = h("section", { class: `place theme-${opts.theme}`, role: "dialog", "aria-label": opts.title },
    h("header", { class: "placeHead" }, back, h("div", { class: "keeper" }, cv, h("div", {}, h("h2", {}, opts.title), h("div", { class: "who" }, v.name), speech))),
  );
  let talkUntil = 0;
  const ctx: PlaceCtx = {
    say: line => { speech.textContent = line; talkUntil = performance.now() + Math.min(2600, 400 + line.length * 28); speech.classList.remove("pop"); void speech.offsetWidth; speech.classList.add("pop"); },
    close: () => { closePlace(); opts.onClose(); },
  };
  const view = opts.make(ctx);
  el.append(h("div", { class: "placeBody" }, view.body));
  document.body.append(el);
  ctx.say(opts.line);
  const tick = (now: number) => { paintPortrait(cv, v, now / 1000, now < talkUntil); if (current) current.raf = requestAnimationFrame(tick); };
  current = { el, view, raf: requestAnimationFrame(tick) };
  back.focus();
}

export function closePlace() {
  if (!current) return;
  cancelAnimationFrame(current.raf);
  current.view.leave?.();
  current.el.remove();
  current = null;
}
export const placeOpen = () => !!current;
export const placeKey = (e: KeyboardEvent) => (current?.view.key ? current.view.key(e) : false);
