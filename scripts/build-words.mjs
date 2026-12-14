// Builds public/words.txt from the raw lists in raw/ (see README):
//   raw/enable.txt  ENABLE word list (public domain): every word a player may enter
//   raw/freq.txt    English word frequencies (FrequencyWords, from subtitles): "word count" per line, most common first
//   raw/web20k.txt  the 20k most common words on the web (first20hours/google-10000-english)
//   raw/bad.txt     words never accepted or shown
// Output: one word per line, 3–12 letters, sorted. A word in UPPERCASE is "common": only common
// words are ever required, targets or keys in a puzzle. Lowercase words are accepted as bonus words.
import { readFileSync, writeFileSync } from "node:fs";
const COMMON_TOP = 25000;
const lines = f => readFileSync(new URL(`../raw/${f}`, import.meta.url), "utf8").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
const bad = new Set(lines("bad.txt").filter(w => /^[a-z]+$/.test(w)));
const extraBad = ["nigger","nigga","faggot","fag","dyke","kike","spic","chink","gook","retard","tranny","whore","slut","cunt","twat","rape","raped","rapes","raping","rapist","nazi","nazis","porn","porno","sex","sexy","penis","vagina","dildo","anus","anal","boob","boobs","tit","tits","cock","cocks","dick","dicks","pussy","bitch","bastard","shit","fuck","piss","crap","damn","hell","ass","arse","kill","killed","kills","drug","drugs","gun","guns","dead","death","die","dies","died"];
// violence/death words stay valid (a player may type them) but are never chosen as answers
const neverCommon = new Set(["kill","killed","kills","killer","drug","drugs","gun","guns","dead","death","die","dies","died","dying","murder","blood","bloody","suicide","corpse","war","wars","bomb","bombs","drunk","beer","wine","booze","vodka","whiskey","cigarette","smoke","god","gods","jesus","satan","devil","hell","damn","sexy","sex","naked","nude","kiss","bed","toilet","poop","pee","fart","butt","vomit","puke",
  // names and foreign words that slip through both frequency lists
  "las","los","lin","san","del","von","der","les","una","mas","tis","mar","ste","dei","jai","ana","ava","eva","ira","ian","lee","han","kim","mae","sri","ching","chang","yang"]);
for (const w of extraBad) if (!neverCommon.has(w)) bad.add(w);
const valid = lines("enable.txt").map(w => w.toLowerCase()).filter(w => /^[a-z]{3,12}$/.test(w) && !bad.has(w));
const validSet = new Set(valid);
const common = new Set();
// A common word must be frequent in both corpora (subtitles alone count names like "parton", "eyre", "rudd").
// Plurals and verb forms pass when their stem does: "trees" because "tree", "baked" because "bake".
const web = new Set(lines("web20k.txt"));
const stems = w => [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ed$/, ""), w.replace(/d$/, ""), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/ied$/, "y"), w.replace(/ies$/, "y"), w.replace(/(.)\1(ed|ing)$/, "$1"), w.replace(/er$/, ""), w.replace(/ly$/, "")];
const onWeb = w => stems(w).some(x => x.length >= 3 && web.has(x));
const THREE_TOP = 6000; // 3-letter words must be much more frequent to count ("heh", "guv" stay bonus words)
lines("freq.txt").forEach((l, rank) => {
  if (common.size >= COMMON_TOP) return;
  const w = l.split(" ")[0];
  if (w.length === 3 && rank >= THREE_TOP) return;
  if (validSet.has(w) && !neverCommon.has(w) && onWeb(w)) common.add(w);
});
const out = valid.map(w => common.has(w) ? w.toUpperCase() : w).join("\n") + "\n";
writeFileSync(new URL("../public/words.txt", import.meta.url), out);
console.log(`valid ${valid.length}, common ${common.size}, bytes ${out.length}`);
