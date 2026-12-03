import {
  ACHIEVEMENTS, BOOKS, BOOST_GEM_COST, CODES, CRATES, DAILY, EDITION_BONUS, GENS, GEN_GROWTH, GILDED_GEM_COST, MILESTONES, RARITIES, RARITY_ORDER, SHELVES, UPGRADES,
  EDITION_MIN_PAGES, editionGain, genCost, plainCrateCost, shelfComplete, type Ach,
} from "./data";
import {
  EVENTS, EVENT_BOOKS, EVENT_BOOST_TOKENS, EVENT_GIFT_TOKENS, EVENT_SET_BONUS, TOKEN_EVERY_SECONDS, TOKEN_PER_CLICKS, WEEKLY_REWARDS, currentEvent, eventByCode, rushStatus, weekKey,
  weeklyEvent, type WeeklyMetric,
} from "./events";
import { DEFAULT_AMBIENT, MOOD_IDS } from "./moods";
import { CHAPTERS } from "./story";
import { QUEST_BONUS, QUEST_REWARD, dailyQuests, type QuestDef, type QuestMetric } from "./quests";
import type { Derived, Reward, Save } from "./types";

export const OFFLINE_CAP_SECONDS = 2 * 60 * 60;
export const OFFLINE_RATE = 0.5;

export function newSave(now = Date.now()): Save {
  return {
    v: 1, pages: 0, runPages: 0, lifePages: 0, gems: 0, editions: 0, clicks: 0,
    gens: GENS.map(() => 0), upgrades: [], books: {}, opened: 0, codes: [], ach: [],
    boostUntil: 0, daily: { last: "", streak: 0 }, lastSeen: now, sound: true, created: now,
    event: { key: "", tokens: 0, gift: "", clickAcc: 0, timeAcc: 0 },
    weekly: { key: "", progress: 0, claimed: [false, false, false] },
    story: { read: 0 },
    quest: { day: "", clicks: 0, staff: 0, crates: 0, minutes: 0, claimed: [false, false, false], bonus: false },
    ambient: { ...DEFAULT_AMBIENT },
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
    for (const b of [...BOOKS, ...EVENT_BOOKS]) { const n = Math.floor(num(o.books?.[b.id])); if (n > 0) books[b.id] = n; }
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
      ambient: {
        on: o.ambient?.on === true,
        volume: typeof o.ambient?.volume === "number" && isFinite(o.ambient.volume) ? Math.min(1, Math.max(0, o.ambient.volume)) : DEFAULT_AMBIENT.volume,
        mood: o.ambient?.mood === "auto" || MOOD_IDS.includes(o.ambient?.mood as never) ? (o.ambient!.mood as string) : "auto",
      },
      story: { read: Math.min(CHAPTERS.length, Math.floor(num(o.story?.read))) },
      quest: {
        day: typeof o.quest?.day === "string" ? o.quest.day : "",
        clicks: num(o.quest?.clicks), staff: num(o.quest?.staff), crates: num(o.quest?.crates), minutes: num(o.quest?.minutes),
        claimed: [0, 1, 2].map((i) => o.quest?.claimed?.[i] === true), bonus: o.quest?.bonus === true,
      },
      weekly: {
        key: typeof o.weekly?.key === "string" ? o.weekly.key : "", progress: num(o.weekly?.progress),
        claimed: [0, 1, 2].map((i) => o.weekly?.claimed?.[i] === true),
      },
      event: {
        key: typeof o.event?.key === "string" ? o.event.key : "", tokens: Math.floor(num(o.event?.tokens)),
        gift: typeof o.event?.gift === "string" ? o.event.gift : "", clickAcc: num(o.event?.clickAcc), timeAcc: num(o.event?.timeAcc),
      },
    };
  } catch {
    return base;
  }
}

// ---------- derived numbers ----------
export const genMultiplier = (owned: number) => Math.pow(2, MILESTONES.filter((m) => owned >= m).length);

/** `liveOn` false ignores festivals and the Reading Rush (used for time spent away). */
export function derive(s: Save, now: number, liveOn = true): Derived {
  let bookBonus = 0;
  for (const b of BOOKS) {
    const copies = s.books[b.id] ?? 0;
    if (copies > 0) bookBonus += RARITIES[b.rarity].bonus * (1 + 0.25 * (copies - 1));
  }
  for (const b of EVENT_BOOKS) if (s.books[b.id]) bookBonus += RARITIES.event.bonus;
  for (const sh of SHELVES) if (shelfComplete(s, sh)) bookBonus += sh.bonus;
  for (const e of EVENTS) if (e.books.every((b) => s.books[b.id])) bookBonus += EVENT_SET_BONUS;
  const ev = liveOn ? currentEvent(now) : null;
  const eventMult = ev ? 1 + ev.def.bonus : 1;
  const rushMult = liveOn && rushStatus(now).active ? 2 : 1;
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
  const all = (1 + bookBonus) * editionMult * globalMult * boostMult * eventMult * rushMult;
  const cps = base * all;
  return { cps, click: clickMult * all + cps * clickCps, bookBonus, editionMult, boostMult, globalMult, allMult: all, eventMult, rushMult };
}

// ---------- earning ----------
export function earn(s: Save, pages: number): Save {
  return { ...s, pages: s.pages + pages, runPages: s.runPages + pages, lifePages: s.lifePages + pages };
}

// ---------- weekly library event ----------
/** Starts a clean week when Monday comes round. */
export function syncWeekly(s: Save, now: number): Save {
  const key = weekKey(now);
  return s.weekly.key === key ? s : { ...s, weekly: { key, progress: 0, claimed: [false, false, false] } };
}

/** Adds to this week's progress when the action matches this week's goal. */
export function addWeekly(s: Save, metric: WeeklyMetric, amount: number, now: number): Save {
  const synced = syncWeekly(s, now);
  if (weeklyEvent(now).metric !== metric) return synced;
  return { ...synced, weekly: { ...synced.weekly, progress: synced.weekly.progress + amount } };
}

// ---------- daily quests ----------
const dayOf = (now: number) => todayKey(new Date(now));

/** Starts clean quests when a new day begins. */
export function syncQuests(s: Save, now: number): Save {
  const day = dayOf(now);
  return s.quest.day === day ? s : { ...s, quest: { day, clicks: 0, staff: 0, crates: 0, minutes: 0, claimed: [false, false, false], bonus: false } };
}

/** Counts an action towards both the weekly event and today's quests. */
function track(s: Save, metric: QuestMetric, amount: number, now: number): Save {
  const w = addWeekly(s, metric, amount, now);
  const synced = syncQuests(w, now);
  return { ...synced, quest: { ...synced.quest, [metric]: synced.quest[metric] + amount } };
}

export interface QuestState { defs: QuestDef[]; progress: number[]; done: boolean[]; claimed: boolean[]; bonus: boolean; allClaimed: boolean }

export function questState(s: Save, now: number): QuestState {
  const q = syncQuests(s, now).quest;
  const defs = dailyQuests(dayOf(now));
  const progress = defs.map((d) => Math.min(d.target, Math.floor(q[d.metric])));
  const done = defs.map((d, i) => progress[i] >= d.target);
  return { defs, progress, done, claimed: q.claimed, bonus: q.bonus, allClaimed: q.claimed.every(Boolean) };
}

/** Rewards waiting to be collected: finished quests plus the all-three bonus. */
export function questsClaimable(s: Save, now: number): number {
  const st = questState(s, now);
  return st.done.filter((d, i) => d && !st.claimed[i]).length + (st.allClaimed && !st.bonus ? 1 : 0);
}

export function questsDone(s: Save, now: number): number {
  return questState(s, now).done.filter(Boolean).length;
}

export function claimQuest(s: Save, i: number, now: number): { save: Save; parts: string[]; pages: number } | null {
  const st = questState(s, now);
  if (i < 0 || i > 2 || !st.done[i] || st.claimed[i]) return null;
  const synced = syncQuests(s, now);
  const claimed = synced.quest.claimed.slice();
  claimed[i] = true;
  return applyReward({ ...synced, quest: { ...synced.quest, claimed } }, { gems: QUEST_REWARD.gems, pagesMinutes: QUEST_REWARD.pagesMinutes, minPages: 50 }, now);
}

export function claimQuestBonus(s: Save, now: number): { save: Save; parts: string[]; pages: number } | null {
  const st = questState(s, now);
  if (!st.allClaimed || st.bonus) return null;
  const synced = syncQuests(s, now);
  return applyReward({ ...synced, quest: { ...synced.quest, bonus: true } }, { gems: QUEST_BONUS.gems, boostMinutes: QUEST_BONUS.boostMinutes }, now);
}

/** How many days in a row the player has claimed their daily reward, and whether it is still alive today. */
export function streakInfo(s: Save, today: string): { days: number; claimedToday: boolean; alive: boolean } {
  if (s.daily.last === today) return { days: s.daily.streak, claimedToday: true, alive: true };
  const alive = isConsecutive(s, today);
  return { days: alive ? s.daily.streak : 0, claimedToday: false, alive };
}

/** How many milestones are reached and still waiting to be claimed. */
export function weeklyClaimable(s: Save, now: number): number {
  const synced = syncWeekly(s, now);
  const def = weeklyEvent(now);
  return def.targets.filter((t, i) => synced.weekly.progress >= t && !synced.weekly.claimed[i]).length;
}

export function weeklyReached(s: Save, now: number): number {
  const synced = syncWeekly(s, now);
  return weeklyEvent(now).targets.filter((t) => synced.weekly.progress >= t).length;
}

export function claimWeekly(s: Save, tier: number, now: number, rng: () => number = Math.random): { save: Save; parts: string[]; crate: CrateResult | null } | null {
  const synced = syncWeekly(s, now);
  const def = weeklyEvent(now);
  if (tier < 0 || tier > 2 || synced.weekly.progress < def.targets[tier] || synced.weekly.claimed[tier]) return null;
  const reward = WEEKLY_REWARDS[tier];
  const claimed = synced.weekly.claimed.slice();
  claimed[tier] = true;
  const base = { ...synced, weekly: { ...synced.weekly, claimed } };
  const r = applyReward(base, { gems: reward.gems, boostMinutes: reward.boostMinutes }, now);
  const crate = reward.crate ? rollCrate(r.save, "gilded", rng) : null;
  return { save: crate ? crate.save : r.save, parts: r.parts, crate };
}

/** Starts a fresh festival wallet when a new festival begins. */
export function syncEvent(s: Save, now: number): Save {
  const ev = currentEvent(now);
  if (!ev || s.event.key === ev.key) return s;
  return { ...s, event: { key: ev.key, tokens: 0, gift: "", clickAcc: 0, timeAcc: 0 } };
}

export function tick(s: Save, dt: number, now: number): Save {
  const gained = derive(s, now).cps * dt;
  let next = { ...earn(syncEvent(s, now), gained), lastSeen: now };
  next = track(next, "minutes", dt / 60, now);
  if (currentEvent(now)) {
    const acc = next.event.timeAcc + dt;
    const t = Math.floor(acc / TOKEN_EVERY_SECONDS);
    next = { ...next, event: { ...next.event, tokens: next.event.tokens + t, timeAcc: acc - t * TOKEN_EVERY_SECONDS } };
  }
  return next;
}

export function click(s: Save, now: number): { save: Save; gained: number } {
  const gained = derive(s, now).click;
  let next = { ...earn(syncEvent(s, now), gained), clicks: s.clicks + 1 };
  next = track(next, "clicks", 1, now);
  if (currentEvent(now)) {
    const acc = next.event.clickAcc + 1;
    const t = Math.floor(acc / TOKEN_PER_CLICKS);
    next = { ...next, event: { ...next.event, tokens: next.event.tokens + t, clickAcc: acc - t * TOKEN_PER_CLICKS } };
  }
  return { save: next, gained };
}

// ---------- festival shop ----------
export function buyEventBook(s: Save, bookId: string, now: number): Save | null {
  const ev = currentEvent(now);
  if (!ev) return null;
  const synced = syncEvent(s, now);
  const book = ev.def.books.find((b) => b.id === bookId);
  if (!book || synced.books[book.id] || synced.event.tokens < book.cost) return null;
  return { ...synced, event: { ...synced.event, tokens: synced.event.tokens - book.cost }, books: { ...synced.books, [book.id]: 1 } };
}

export function buyEventBoost(s: Save, now: number): Save | null {
  if (!currentEvent(now)) return null;
  const synced = syncEvent(s, now);
  if (synced.event.tokens < EVENT_BOOST_TOKENS) return null;
  return { ...synced, event: { ...synced.event, tokens: synced.event.tokens - EVENT_BOOST_TOKENS }, boostUntil: Math.max(now, synced.boostUntil) + 10 * 60000 };
}

export function eventGiftReady(s: Save, today: string, now: number): boolean {
  const ev = currentEvent(now);
  return !!ev && s.event.gift !== `${ev.key}:${today}`;
}

export function claimEventGift(s: Save, today: string, now: number): Save | null {
  const ev = currentEvent(now);
  if (!ev || !eventGiftReady(s, today, now)) return null;
  const synced = syncEvent(s, now);
  return { ...synced, event: { ...synced.event, tokens: synced.event.tokens + EVENT_GIFT_TOKENS, gift: `${ev.key}:${today}` } };
}

// ---------- helpers (generators) ----------
export function maxAffordable(s: Save, i: number): number {
  const g = GENS[i], owned = s.gens[i];
  const q = Math.floor(Math.log(1 + (s.pages * (GEN_GROWTH - 1)) / (g.baseCost * Math.pow(GEN_GROWTH, owned))) / Math.log(GEN_GROWTH));
  let n = Math.max(0, q);
  while (n > 0 && genCost(i, owned, n) > s.pages) n--; // guard against rounding
  return n;
}

export function buyGen(s: Save, i: number, qty: number | "max", now: number = Date.now()): Save | null {
  const n = qty === "max" ? maxAffordable(s, i) : qty;
  if (n < 1) return null;
  const cost = genCost(i, s.gens[i], n);
  if (cost > s.pages) return null;
  const gens = s.gens.slice();
  gens[i] += n;
  return track({ ...s, pages: s.pages - cost, gens }, "staff", n, now);
}

export function buyUpgrade(s: Save, id: string): Save | null {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || s.upgrades.includes(id) || s.pages < u.cost) return null;
  return { ...s, pages: s.pages - u.cost, upgrades: [...s.upgrades, id] };
}

// ---------- crates ----------
export interface CrateResult { save: Save; bookId: string; isNew: boolean; copies: number }

/** Picks a book for a crate that has already been paid for (or is a free reward). */
function rollCrate(s: Save, crateId: "plain" | "gilded", rng: () => number): CrateResult {
  const crate = CRATES.find((c) => c.id === crateId)!;
  const total = RARITY_ORDER.reduce((a, r) => a + crate.weights[r], 0);
  let roll = rng() * total;
  let rarity = RARITY_ORDER[0];
  for (const r of RARITY_ORDER) { roll -= crate.weights[r]; if (roll < 0) { rarity = r; break; } }
  if (crate.weights[rarity] === 0) rarity = RARITY_ORDER.find((r) => crate.weights[r] > 0)!;
  const pool = BOOKS.filter((b) => b.rarity === rarity);
  const book = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  const copies = (s.books[book.id] ?? 0) + 1;
  return { save: { ...s, books: { ...s.books, [book.id]: copies }, opened: s.opened + 1 }, bookId: book.id, isNew: copies === 1, copies };
}

export function openCrate(s: Save, crateId: "plain" | "gilded", rng: () => number = Math.random, now: number = Date.now()): CrateResult | null {
  let next = s;
  if (crateId === "plain") {
    const cost = plainCrateCost(s.opened);
    if (s.pages < cost) return null;
    next = { ...s, pages: s.pages - cost };
  } else {
    if (s.gems < GILDED_GEM_COST) return null;
    next = { ...s, gems: s.gems - GILDED_GEM_COST };
  }
  const r = rollCrate(next, crateId, rng);
  return { ...r, save: track(r.save, "crates", 1, now) };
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
  if (!def) {
    const fest = eventByCode(code);
    if (!fest) return fail("That code doesn't exist. Check the spelling.");
    const ev = currentEvent(now);
    if (!ev || ev.def.id !== fest.id) return fail(`This code has expired. Look out for it when the ${fest.name} comes back.`);
    const used = `${code}@${ev.key}`;
    if (s.codes.includes(used)) return fail("You already redeemed this code.");
    const r = applyReward({ ...s, codes: [...s.codes, used] }, fest.codeReward, now);
    return { ok: true, message: "Code redeemed!", save: r.save, pages: r.pages, parts: r.parts };
  }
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
  const pages = derive(s, 0, false).cps * seconds * OFFLINE_RATE; // boosts, festivals and the Rush do not run while away
  return { save: { ...earn(s, pages), lastSeen: now }, pages, seconds: away };
}

// ---------- guidance for new players ----------
export interface Goal { id: string; text: string; value?: number; target?: number }

/** The single most useful thing to do next, in plain words. Walks a new player through the game. */
export function nextGoal(s: Save): Goal {
  if (s.clicks < 10) return { id: "read", text: "Tap the tome to read your first pages.", value: s.clicks, target: 10 };
  if (s.gens.every((n) => n === 0)) return { id: "hire", text: "Spend 15 pages in the Shop to hire your first Apprentice Scribe.", value: Math.floor(s.pages), target: 15 };
  if (s.lifePages < 1000) return { id: "grow", text: "Keep reading and hiring staff. Reach 1,000 pages.", value: Math.floor(s.lifePages), target: 1000 };
  if (s.opened === 0) return { id: "crate", text: "Open a Dusty Crate in the Library tab to find your first book.", value: Math.floor(s.pages), target: plainCrateCost(0) };
  if (s.codes.length === 0) return { id: "code", text: "Open the Codes tab and redeem the code WELCOME." };
  if (!s.daily.last) return { id: "daily", text: "Claim your daily reward in the Quests tab." };
  if (s.editions === 0 && s.runPages < EDITION_MIN_PAGES) return { id: "edition", text: "Earn 1,000,000 pages in one run to publish your first New Edition.", value: Math.floor(s.runPages), target: EDITION_MIN_PAGES };
  if (s.editions === 0) return { id: "publish", text: "You can publish a New Edition now. Open the Edition tab." };
  const owned = BOOKS.filter((b) => s.books[b.id]).length;
  return owned < BOOKS.length
    ? { id: "collect", text: `Collect every book. ${BOOKS.length - owned} still missing.`, value: owned, target: BOOKS.length }
    : { id: "festival", text: "You own every standard book. Hunt the limited festival books." };
}
