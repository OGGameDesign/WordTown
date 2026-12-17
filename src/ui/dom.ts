export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
export function h(tag: string, attrs: Record<string, any> = {}, ...kids: (Node | string | null | false | undefined)[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const k of kids) if (k != null && k !== false) e.append(k as any);
  return e;
}
export const reduced: { readonly matches: boolean } = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? { matches: false }; // no window in the tests

let toastT = 0;
export function toast(msg: string, kind: "" | "bad" | "good" = "") {
  let t = document.getElementById("toast");
  if (!t) { t = h("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.append(t); }
  t.textContent = msg; t.className = "on " + kind;
  clearTimeout(toastT); toastT = window.setTimeout(() => t!.className = "", 2400);
}

/** a number that floats up from an element: "+3" */
export function floatUp(from: Element, text: string, cls = "") {
  if (reduced.matches) return;
  const r = from.getBoundingClientRect(), f = h("div", { class: "floatUp " + cls }, text);
  f.style.left = r.left + r.width / 2 + "px"; f.style.top = r.top + "px";
  document.body.append(f); f.addEventListener("animationend", () => f.remove());
}
