// The letter wheel shared by every wheel puzzle (from Karma Garden and Hidden Haiku): tap letters one by one
// and press ✓, or swipe across them and let go. Each tile is used at most once per word. Typing works too.
import { h, reduced } from "./dom";

export interface WheelOpts {
  letters: string[];
  /** return true if the word was accepted (the wheel clears either way) */
  onWord: (word: string) => void;
  minLen?: number;
}

export class Wheel {
  el: HTMLElement; private ring: HTMLElement; private trail: SVGSVGElement; current: HTMLElement;
  private order: string[]; private sel: number[] = []; private drag = false; private adds = 0;
  constructor(private o: WheelOpts) {
    this.order = [...o.letters];
    this.current = h("div", { class: "current", "aria-live": "polite" });
    this.ring = h("div", { class: "wheel", role: "group", "aria-label": "Letter wheel" });
    this.trail = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.ring.append(this.trail);
    const shuffle = h("button", { class: "btn ghost sm", title: "Shuffle the letters", onclick: () => this.shuffle() }, "⟳ Shuffle");
    this.el = h("div", { class: "wheelWrap" }, this.current, this.ring, h("div", { class: "row" }, shuffle));
    this.render(true);
    this.bind();
  }

  setLetters(ls: string[]) { this.order = [...ls]; this.sel = []; this.render(true); }
  word() { return this.sel.map(i => this.order[i]).join(""); }

  private render(fresh = false) {
    this.ring.querySelectorAll(".tile").forEach(e => e.remove());
    const n = this.order.length;
    this.order.forEach((ch, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      const b = h("button", { class: "tile" + (fresh && !reduced.matches ? " in" : ""), "data-i": i, tabindex: -1, "aria-label": ch }, ch);
      b.style.left = 50 + 36 * Math.cos(a) + "%"; b.style.top = 50 + 36 * Math.sin(a) + "%";
      b.style.setProperty("--d", String(i));
      this.ring.append(b);
    });
    this.draw();
  }

  private draw() {
    this.ring.querySelectorAll<HTMLElement>(".tile").forEach(t => t.classList.toggle("sel", this.sel.includes(+t.dataset.i!)));
    const w = this.word();
    this.current.innerHTML = "";
    if (w) this.current.append(
      h("span", { class: "w" }, w),
      h("button", { class: "key", "aria-label": "Delete the last letter", onclick: () => { this.sel.pop(); this.draw(); } }, "⌫"),
      h("button", { class: "key ok", "aria-label": "Enter the word", onclick: () => this.submit() }, "✓"),
    );
    else this.current.append(h("span", { class: "hint" }, "Tap or swipe letters"));
    const box = this.ring.getBoundingClientRect();
    const pts = this.sel.map(i => {
      const t = this.ring.querySelector<HTMLElement>(`.tile[data-i="${i}"]`)!;
      return [(parseFloat(t.style.left) * box.width) / 100, (parseFloat(t.style.top) * box.height) / 100];
    });
    this.trail.setAttribute("viewBox", `0 0 ${box.width || 1} ${box.height || 1}`);
    this.trail.innerHTML = pts.length > 1 ? `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>` : "";
  }

  shake() { this.current.classList.remove("bad"); void this.current.offsetWidth; this.current.classList.add("bad"); }

  submit() {
    const w = this.word();
    this.sel = []; this.draw();
    if (w.length >= (this.o.minLen ?? 3)) this.o.onWord(w);
    else if (w) this.shake();
  }

  shuffle() {
    const l = this.order;
    for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; }
    this.sel = []; this.render();
  }

  private tileAt(x: number, y: number) {
    const e = document.elementFromPoint(x, y) as HTMLElement | null;
    return e && e.classList.contains("tile") && this.ring.contains(e) ? +e.dataset.i! : null;
  }

  private bind() {
    this.ring.addEventListener("pointerdown", e => {
      const i = this.tileAt(e.clientX, e.clientY); if (i === null) return;
      e.preventDefault(); this.drag = true; this.adds = 0;
      if (this.sel.includes(i)) { if (this.sel[this.sel.length - 1] === i) { this.sel.pop(); this.drag = false; } }
      else { this.sel.push(i); this.adds++; }
      this.draw();
    });
    this.ring.addEventListener("pointermove", e => {
      if (!this.drag) return;
      const i = this.tileAt(e.clientX, e.clientY); if (i === null) return;
      if (!this.sel.includes(i)) { this.sel.push(i); this.adds++; this.draw(); }
      else if (this.sel.length > 1 && this.sel[this.sel.length - 2] === i) { this.sel.pop(); this.adds--; this.draw(); }
    });
    addEventListener("pointerup", () => { if (this.drag && this.adds > 1) this.submit(); this.drag = false; });
    addEventListener("resize", () => this.draw());
  }

  /** typing: letters pick the first unused tile with that letter */
  key(e: KeyboardEvent) {
    if (!this.el.isConnected) return false;
    if (e.key === "Enter") { this.submit(); return true; }
    if (e.key === "Backspace") { this.sel.pop(); this.draw(); return true; }
    if (e.key === " ") { this.shuffle(); return true; }
    if (/^[a-z]$/i.test(e.key)) {
      const ch = e.key.toUpperCase(), i = this.order.findIndex((c, k) => c === ch && !this.sel.includes(k));
      if (i >= 0) { this.sel.push(i); this.draw(); } else this.shake();
      return true;
    }
    return false;
  }
}
