// The word list (public/words.txt, built by scripts/build-words.mjs). UPPERCASE lines are "common" words:
// only these are ever required or targets. Every line is a word a player may enter.
export interface Dict {
  words: string[];
  masks: Uint32Array;
  common: Set<string>;
  valid: Set<string>;
  /** common words of each length, for picking puzzle roots */
  commonByLen: Map<number, string[]>;
}

let D: Dict | null = null;

const maskOf = (w: string) => {
  let m = 0;
  for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - 97);
  return m >>> 0;
};
export const distinct = (w: string) => new Set(w).size;

export function initDict(text: string): Dict {
  const words: string[] = [];
  const common = new Set<string>();
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) continue;
    const w = t.toLowerCase();
    words.push(w);
    if (t !== w) common.add(w);
  }
  const masks = new Uint32Array(words.length);
  words.forEach((w, i) => (masks[i] = maskOf(w)));
  const commonByLen = new Map<number, string[]>();
  for (const w of common) {
    const a = commonByLen.get(w.length) || [];
    a.push(w);
    commonByLen.set(w.length, a);
  }
  for (const a of commonByLen.values()) a.sort();
  D = { words, masks, common, valid: new Set(words), commonByLen };
  return D;
}

export async function loadDict(): Promise<Dict> {
  if (D) return D;
  const r = await fetch(`${import.meta.env.BASE_URL}words.txt`);
  return initDict(await r.text());
}

export const dict = () => {
  if (!D) throw new Error("dictionary not loaded");
  return D;
};
export const isValid = (w: string) => dict().valid.has(w.toLowerCase());
export const isCommon = (w: string) => dict().common.has(w.toLowerCase());

const counts = (w: string) => {
  const c = new Uint8Array(26);
  for (let i = 0; i < w.length; i++) c[w.charCodeAt(i) - 97]++;
  return c;
};

/** Words of at least minLen letters that can be spelled from `letters`.
 *  multiset: each letter tile used at most once (a wheel). Otherwise letters may repeat (a hive). */
export function wordsFrom(letters: string, { minLen = 3, multiset = true, must = "" } = {}): string[] {
  const d = dict();
  const L = letters.toLowerCase();
  const allow = maskOf(L);
  const need = must ? maskOf(must.toLowerCase()) : 0;
  const have = counts(L);
  const out: string[] = [];
  for (let i = 0; i < d.words.length; i++) {
    const m = d.masks[i];
    if ((m & ~allow) !== 0 || (m & need) !== need) continue;
    const w = d.words[i];
    if (w.length < minLen || (multiset && w.length > L.length)) continue;
    if (multiset) {
      const c = counts(w);
      let ok = true;
      for (let k = 0; k < 26; k++) if (c[k] > have[k]) { ok = false; break; }
      if (!ok) continue;
    }
    out.push(w);
  }
  return out.sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
}
