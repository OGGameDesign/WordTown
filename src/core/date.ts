// The game day is the player's local calendar day. ?date=YYYY-MM-DD in the URL pretends it is another day
// (for testing the midnight reset and streaks).
const override = typeof location !== "undefined" ? new URLSearchParams(location.search).get("date") : null;

export function now(): Date {
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
    const d = new Date();
    const [y, m, day] = override.split("-").map(Number);
    d.setFullYear(y, m - 1, day);
    return d;
  }
  return new Date();
}

export const dayKey = (d: Date = now()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Whole days from a to b (YYYY-MM-DD keys). */
export function daysBetween(a: string, b: string): number {
  const t = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  return Math.round((t(b) - t(a)) / 864e5);
}

export type Season = "spring" | "summer" | "autumn" | "winter";
export function season(d: Date = now()): Season {
  const m = d.getMonth();
  return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn";
}

/** 0..24, fractional hours, for the sky tint. ?hour=21 overrides it. */
export function hourOfDay(): number {
  const h = typeof location !== "undefined" ? new URLSearchParams(location.search).get("hour") : null;
  if (h != null && !isNaN(+h)) return +h;
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
