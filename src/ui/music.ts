// The town's music, and other long recordings (the storm's rain). Browsers keep a page silent until the player first
// taps or presses a key, so everything here waits for that, then fades in.
import { emit, on } from "../core/events";
import { S, save } from "../core/save";
import { h } from "./dom";
import { audio } from "./sfx";

const loops: Loop[] = [];
/** a looping recording that fades between volumes. The volume goes through Web Audio because iPhones ignore `el.volume`. */
export class Loop {
  private el: HTMLAudioElement | null = null; private gain: GainNode | null = null; private off = 0; private level = 0;
  constructor(private file: string) { loops.push(this); }
  fade(level: number, secs = 1) {
    this.level = level;
    const ac = audio();
    if (!ac || (!level && !this.el)) return;
    if (!this.el) {
      this.el = new Audio(`${import.meta.env.BASE_URL}audio/${this.file}`); this.el.loop = true;
      this.gain = ac.createGain(); this.gain.gain.value = 0;
      ac.createMediaElementSource(this.el).connect(this.gain).connect(ac.destination);
    }
    const g = this.gain!.gain, t = ac.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level, t + secs);
    clearTimeout(this.off);
    if (level) { if (this.el.paused && !document.hidden) void this.el.play().catch(() => {}); } // refused: the next tap tries again
    else this.off = window.setTimeout(() => this.el!.pause(), secs * 1000 + 50);
  }
  /** silent while the player is in another tab */
  hidden(away: boolean) { if (!this.el) return; if (away) this.el.pause(); else if (this.level) void this.el.play().catch(() => {}); }
}

const song = new Loop("town.mp3"), VOLUME = 0.4;
let touched = false, hushed = false;
const wanted = () => (S.settings.music && !hushed ? VOLUME : 0);
const play = (secs = 1) => { if (touched) song.fade(wanted(), secs); };
/** hold the music back (during the storm), or let it return */
export function hush(quiet: boolean, secs = 1.5) { hushed = quiet; play(secs); }

export function startMusic() {
  // the first tap starts it; later ones only matter if the browser has since put the sound to sleep
  const wake = () => { const ac = audio(); if (touched && ac?.state === "running") return; touched = true; void ac?.resume(); play(2); };
  for (const e of ["pointerup", "click", "keydown"]) addEventListener(e, wake, true);
  document.addEventListener("visibilitychange", () => loops.forEach(l => l.hidden(document.hidden)));
}

export function setMusic(yes: boolean) { S.settings.music = yes; save(); play(0.4); emit("music"); }

/** the round mute button on the menu and in the town */
export function muteButton(cls = "") {
  const b = h("button", { class: `round mute ${cls}`, onclick: () => setMusic(!S.settings.music),
    html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="6.4" cy="17.6" rx="3.3" ry="2.6" fill="currentColor"/><ellipse cx="16.4" cy="15.6" rx="3.3" ry="2.6" fill="currentColor"/><g class="slash"><path d="M3 3l18 18" stroke="#7a1220" stroke-width="6" stroke-linecap="round"/><path d="M3 3l18 18" stroke="#ff5a6a" stroke-width="3.2" stroke-linecap="round"/></g></svg>` });
  return synced(b, () => { const s = S.settings.music ? "Mute music" : "Turn music on"; b.classList.toggle("off", !S.settings.music); b.setAttribute("aria-label", s); b.title = s; });
}
/** the same switch as a labelled button, for the settings pop-ups */
export function musicToggle() {
  const b = h("button", { class: "gloss purple", onclick: () => setMusic(!S.settings.music) });
  return synced(b, () => { b.textContent = `Music: ${S.settings.music ? "On" : "Off"}`; b.setAttribute("aria-pressed", String(S.settings.music)); });
}
/** repaint whenever the setting changes, until the button has left the page */
function synced(b: HTMLElement, paint: () => void) {
  let seen = false;
  const stop = on("music", () => { seen ||= b.isConnected; if (seen && !b.isConnected) return stop(); paint(); });
  paint();
  return b;
}
