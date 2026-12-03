const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

const trim = (s: string) => (s.includes(".") ? s.replace(/\.?0+$/, "") : s);

/** 1234 -> "1.23K". Small numbers keep a decimal so slow early production is visible. */
export function fmt(n: number): string {
  if (!isFinite(n)) return "Infinity";
  if (n < 0) return "-" + fmt(-n);
  if (n < 10) return trim(n.toFixed(2));
  if (n < 1000) return n < 100 ? trim(n.toFixed(1)) : String(Math.floor(n));
  const tier = Math.min(SUFFIXES.length - 1, Math.floor(Math.log10(n) / 3));
  if (tier >= SUFFIXES.length - 1 && n >= 1e36) return n.toExponential(2).replace("e+", "e");
  const v = n / Math.pow(1000, tier);
  return trim(v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)) + SUFFIXES[tier];
}

export function fmtTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function fmtAway(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"}`;
  const h = Math.floor(m / 60);
  return `${h} hour${h === 1 ? "" : "s"}${m % 60 ? ` ${m % 60} min` : ""}`;
}

/** 90 minutes -> "1h 30m", 3 days -> "3d 4h". For festival countdowns. */
export function fmtCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtMonthDay = ([m, d]: [number, number]) => `${MONTHS[m - 1]} ${d}`;
