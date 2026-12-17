// Small synthesized sounds. Nothing to download; silent when the Sound setting is off.
import { S } from "../core/save";
let ac: AudioContext | null = null;
const TUNES = { coin: [[1319, 0, .06], [1760, .05, .14]], boing: [[196, 0, .12], [392, .08, .14], [294, .2, .12], [587, .3, .3]], tap: [[660, 0, .05]], bad: [[220, 0, .12], [180, .09, .16]], word: [[523, 0, .1], [784, .08, .18]], secret: [[659, 0, .1], [880, .08, .1], [1175, .16, .3]], star: [[784, 0, .1], [988, .1, .1], [1319, .2, .35]], win: [[523, 0, .15], [659, .13, .15], [784, .26, .15], [1047, .39, .6]] } as const;
/** the one audio context everything plays through; null where there is no audio */
export function audio(): AudioContext | null { try { return (ac ||= new AudioContext()); } catch { return null; } }
/** a crack, then a long low rumble. `near` is 0 to 1. */
export function thunder(near: number) {
  const ac = S.settings.sound ? audio() : null;
  if (!ac) return;
  const len = 3.2, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const [type, from, to, vol, wait, dur] of [["bandpass", 2400, 500, 0.3 * near, 0, 0.35], ["lowpass", 420, 60, 0.9 * near, 0.04 + (1 - near) * 0.5, len - 0.1]] as const) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + wait;
    s.buffer = buf; f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + dur + 0.05);
  }
}
export function sfx(name: keyof typeof TUNES) {
  if (!S.settings.sound) return;
  try {
    if (!audio() || !ac) return;
    if (ac.state === "suspended") void ac.resume();
    for (const [f, at, len] of TUNES[name]) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = name === "bad" ? "sine" : "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
    }
  } catch { /* no audio here: play on silently */ }
}
