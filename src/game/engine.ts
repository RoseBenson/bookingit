import {
  ACHIEVEMENTS, BOOKS, BOOST_GEM_COST, CODES, CRATES, DAILY, EDITION_BONUS, GENS, GEN_GROWTH, GILDED_GEM_COST, MILESTONES, RARITIES, RARITY_ORDER, UPGRADES,
  editionGain, genCost, plainCrateCost, type Ach,
} from "./data";
import type { Derived, Reward, Save } from "./types";

export const OFFLINE_CAP_SECONDS = 2 * 60 * 60;
export const OFFLINE_RATE = 0.5;

export function newSave(now = Date.now()): Save {
  return {
    v: 1, pages: 0, runPages: 0, lifePages: 0, gems: 0, editions: 0, clicks: 0,
    gens: GENS.map(() => 0), upgrades: [], books: {}, opened: 0, codes: [], ach: [],
    boostUntil: 0, daily: { last: "", streak: 0 }, lastSeen: now, sound: true, created: now,
  };
}

const num = (v: unknown, d = 0) => (typeof v === "number" && isFinite(v) && v >= 0 ? v : d);

/** Reads a stored save defensively, so an old or damaged save never crashes the game. */
export function parseSave(raw: string | null, now = Date.now()): Save {
  const base = newSave(now);
  if (!raw) return base;
  try {
    const o = JSON.parse(raw) as Partial<Save>;
    const gens = GENS.map((_, i) => Math.floor(num(o.gens?.[i])));
    const books: Record<string, number> = {};
    for (const b of BOOKS) { const n = Math.floor(num(o.books?.[b.id])); if (n > 0) books[b.id] = n; }
    return {
      ...base,
      pages: num(o.pages), runPages: num(o.runPages), lifePages: num(o.lifePages), gems: Math.floor(num(o.gems)),
      editions: Math.floor(num(o.editions)), clicks: Math.floor(num(o.clicks)), gens,
      upgrades: (o.upgrades ?? []).filter((id) => UPGRADES.some((u) => u.id === id)),
      books, opened: Math.floor(num(o.opened)),
      codes: (o.codes ?? []).filter((c) => typeof c === "string"),
      ach: (o.ach ?? []).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)),
      boostUntil: num(o.boostUntil), lastSeen: num(o.lastSeen, now),
      daily: { last: typeof o.daily?.last === "string" ? o.daily.last : "", streak: Math.floor(num(o.daily?.streak)) },
      sound: o.sound !== false, created: num(o.created, now),
    };
  } catch {
    return base;
  }
}

// ---------- derived numbers ----------
export const genMultiplier = (owned: number) => Math.pow(2, MILESTONES.filter((m) => owned >= m).length);

export function derive(s: Save, now: number): Derived {
  let bookBonus = 0;
  for (const b of BOOKS) {
    const copies = s.books[b.id] ?? 0;
    if (copies > 0) bookBonus += RARITIES[b.rarity].bonus * (1 + 0.25 * (copies - 1));
  }
  const editionMult = 1 + EDITION_BONUS * s.editions;
  const boostMult = now < s.boostUntil ? 2 : 1;
  let globalMult = 1, clickMult = 1, clickCps = 0;
  for (const id of s.upgrades) {
    const u = UPGRADES.find((x) => x.id === id);
    if (!u) continue;
    if (u.kind === "global") globalMult *= u.value;
    else if (u.kind === "click") clickMult *= u.value;
    else clickCps += u.value;
  }
  let base = 0;
  GENS.forEach((g, i) => { base += g.cps * s.gens[i] * genMultiplier(s.gens[i]); });
  const all = (1 + bookBonus) * editionMult * globalMult * boostMult;
  const cps = base * all;
  return { cps, click: clickMult * all + cps * clickCps, bookBonus, editionMult, boostMult, globalMult, allMult: all };
}

// ---------- earning ----------
export function earn(s: Save, pages: number): Save {
  return { ...s, pages: s.pages + pages, runPages: s.runPages + pages, lifePages: s.lifePages + pages };
}

export function tick(s: Save, dt: number, now: number): Save {
  const gained = derive(s, now).cps * dt;
  return { ...earn(s, gained), lastSeen: now };
}

export function click(s: Save, now: number): { save: Save; gained: number } {
  const gained = derive(s, now).click;
  return { save: { ...earn(s, gained), clicks: s.clicks + 1 }, gained };
}

// ---------- helpers (generators) ----------
export function maxAffordable(s: Save, i: number): number {
  const g = GENS[i], owned = s.gens[i];
  const q = Math.floor(Math.log(1 + (s.pages * (GEN_GROWTH - 1)) / (g.baseCost * Math.pow(GEN_GROWTH, owned))) / Math.log(GEN_GROWTH));
  let n = Math.max(0, q);
  while (n > 0 && genCost(i, owned, n) > s.pages) n--; // guard against rounding
  return n;
}

export function buyGen(s: Save, i: number, qty: number | "max"): Save | null {
  const n = qty === "max" ? maxAffordable(s, i) : qty;
  if (n < 1) return null;
  const cost = genCost(i, s.gens[i], n);
  if (cost > s.pages) return null;
  const gens = s.gens.slice();
  gens[i] += n;
  return { ...s, pages: s.pages - cost, gens };
}

export function buyUpgrade(s: Save, id: string): Save | null {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || s.upgrades.includes(id) || s.pages < u.cost) return null;
  return { ...s, pages: s.pages - u.cost, upgrades: [...s.upgrades, id] };
}

// ---------- crates ----------
export interface CrateResult { save: Save; bookId: string; isNew: boolean; copies: number }

export function openCrate(s: Save, crateId: "plain" | "gilded", rng: () => number = Math.random): CrateResult | null {
  const crate = CRATES.find((c) => c.id === crateId)!;
  let next = s;
  if (crateId === "plain") {
    const cost = plainCrateCost(s.opened);
    if (s.pages < cost) return null;
    next = { ...s, pages: s.pages - cost };
  } else {
    if (s.gems < GILDED_GEM_COST) return null;
    next = { ...s, gems: s.gems - GILDED_GEM_COST };
  }
  const total = RARITY_ORDER.reduce((a, r) => a + crate.weights[r], 0);
  let roll = rng() * total;
  let rarity = RARITY_ORDER[0];
  for (const r of RARITY_ORDER) { roll -= crate.weights[r]; if (roll < 0) { rarity = r; break; } }
  if (crate.weights[rarity] === 0) rarity = RARITY_ORDER.find((r) => crate.weights[r] > 0)!;
  const pool = BOOKS.filter((b) => b.rarity === rarity);
  const book = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  const copies = (s.books[book.id] ?? 0) + 1;
  return { save: { ...next, books: { ...next.books, [book.id]: copies }, opened: next.opened + 1 }, bookId: book.id, isNew: copies === 1, copies };
}

// ---------- boosts ----------
export function buyBoost(s: Save, now: number): Save | null {
  if (s.gems < BOOST_GEM_COST) return null;
  return { ...s, gems: s.gems - BOOST_GEM_COST, boostUntil: Math.max(now, s.boostUntil) + 10 * 60000 };
}

// ---------- rewards, codes and daily ----------
export function applyReward(s: Save, r: Reward, now: number): { save: Save; parts: string[]; pages: number } {
  const d = derive(s, now);
  const parts: string[] = [];
  let next = s, pages = 0;
  if (r.pagesMinutes) {
    pages = Math.max(r.minPages ?? 0, d.cps * 60 * r.pagesMinutes);
    next = earn(next, pages);
  }
  if (r.gems) { next = { ...next, gems: next.gems + r.gems }; parts.push(`${r.gems} gems`); }
  if (r.boostMinutes) {
    next = { ...next, boostUntil: Math.max(now, next.boostUntil) + r.boostMinutes * 60000 };
    parts.push(`${r.boostMinutes} min of 2x pages`);
  }
  return { save: next, parts, pages };
}

export interface RedeemResult { ok: boolean; message: string; save: Save; pages: number; parts: string[] }

export const normaliseCode = (input: string) => input.trim().toUpperCase().replace(/\s+/g, "");

export function redeem(s: Save, input: string, now: number): RedeemResult {
  const code = normaliseCode(input);
  const fail = (message: string): RedeemResult => ({ ok: false, message, save: s, pages: 0, parts: [] });
  if (!code) return fail("Type a code first.");
  const def = CODES.find((c) => c.code === code);
  if (!def) return fail("That code doesn't exist. Check the spelling.");
  if (def.status === "expired") return fail("This code has expired.");
  if (s.codes.includes(code)) return fail("You already redeemed this code.");
  const r = applyReward({ ...s, codes: [...s.codes, code] }, def.reward, now);
  return { ok: true, message: "Code redeemed!", save: r.save, pages: r.pages, parts: r.parts };
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayNumber = (key: string) => Math.round(Date.parse(key + "T00:00:00Z") / 86400000);

const isConsecutive = (s: Save, today: string) => !!s.daily.last && dayNumber(today) - dayNumber(s.daily.last) === 1;

/** nextDay is the 0-based position (0 to 6) in the weekly reward track that a claim would pay out. */
export function dailyStatus(s: Save, today: string): { canClaim: boolean; nextDay: number } {
  if (s.daily.last === today) return { canClaim: false, nextDay: s.daily.streak % 7 };
  return { canClaim: true, nextDay: isConsecutive(s, today) ? s.daily.streak % 7 : 0 };
}

export function claimDaily(s: Save, today: string, now: number): { save: Save; day: number; pages: number; gems: number } | null {
  const st = dailyStatus(s, today);
  if (!st.canClaim) return null;
  const streak = isConsecutive(s, today) ? s.daily.streak + 1 : 1;
  const reward = DAILY[st.nextDay];
  const r = applyReward({ ...s, daily: { last: today, streak } }, { gems: reward.gems, pagesMinutes: reward.pagesMinutes, minPages: 100 }, now);
  return { save: r.save, day: st.nextDay, pages: r.pages, gems: reward.gems };
}


// ---------- editions (rebirth) ----------
export function rebirth(s: Save): Save | null {
  const gain = editionGain(s.runPages);
  if (gain < 1) return null;
  return { ...s, editions: s.editions + gain, pages: 0, runPages: 0, gens: GENS.map(() => 0), upgrades: [] };
}

// ---------- achievements ----------
export function checkAchievements(s: Save, now: number): { save: Save; unlocked: Ach[] } {
  const d = derive(s, now);
  const unlocked = ACHIEVEMENTS.filter((a) => !s.ach.includes(a.id) && a.test(s, d));
  if (!unlocked.length) return { save: s, unlocked };
  return { save: { ...s, ach: [...s.ach, ...unlocked.map((a) => a.id)], gems: s.gems + unlocked.reduce((n, a) => n + a.gems, 0) }, unlocked };
}

// ---------- offline progress ----------
export function offlineEarnings(s: Save, now: number): { save: Save; pages: number; seconds: number } {
  const away = Math.max(0, (now - s.lastSeen) / 1000);
  if (away < 60) return { save: s, pages: 0, seconds: 0 };
  const seconds = Math.min(away, OFFLINE_CAP_SECONDS);
  const pages = derive(s, 0).cps * seconds * OFFLINE_RATE; // boosts do not run while away
  return { save: { ...earn(s, pages), lastSeen: now }, pages, seconds: away };
}
