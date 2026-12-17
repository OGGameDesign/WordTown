// What the storm broke, in the order the town gets it back. Each finished daily puzzle restores the next one,
// for good (its id goes in S.built). The bridge is separate: it has its own puzzle.
import { S } from "../core/save";
import type { DecoKind } from "../town/map";

export interface Restore { id: string; name: string; icon: string; kind: DecoKind; spots: [number, number][] }
export const RESTORES: Restore[] = [
  { id: "fountain", name: "The fountain", icon: "⛲", kind: "fountain", spots: [[12, 12]] },
  { id: "lanterns", name: "The street lanterns", icon: "🏮", kind: "lamp", spots: [[10, 10], [14, 10], [10, 14], [14, 14], [11, 18], [17, 13]] },
  { id: "planters", name: "The flower beds", icon: "🌷", kind: "planter", spots: [[15, 13], [16, 13], [18, 13], [7, 13]] },
  { id: "benches", name: "The park benches", icon: "🪑", kind: "bench", spots: [[10, 9], [11, 9]] },
  { id: "tables", name: "The café tables", icon: "⛱️", kind: "table", spots: [[15, 8], [16, 8]] },
  { id: "signpost", name: "The signpost", icon: "🪧", kind: "signpost", spots: [[11, 16]] },
  { id: "well", name: "The wishing well", icon: "🪣", kind: "well", spots: [[19, 14]] },
  { id: "arch", name: "The flower arch", icon: "🌸", kind: "arch", spots: [[12, 20]] },
];
export const nextRestore = (built: string[] = S.built) => RESTORES.find(r => !built.includes(r.id));

/** restored since the player last saw the town, waiting to be shown off */
export const pending: string[] = [];
export function restoreNext(): Restore | undefined {
  const r = nextRestore();
  if (r) { S.built.push(r.id); pending.push(r.id); }
  return r;
}
