// Shared helpers for the check scripts: seeding a save and display settings before the app starts, and reaching each screen.
import { sleep, open } from "./cdp.mjs";

export const PORT = process.env.PORT ?? 4274;
export const BASE = `http://127.0.0.1:${PORT}/`;
export const SAVE_KEY = "bookworm-tycoon-save-v1";

/** localStorage for a theme name: light, dark, contrast (high contrast on dark) or contrastlight (high contrast on light). */
export const prefsFor = (theme, extra = {}) => ({ theme: theme === "dark" || theme === "contrast" ? "dark" : "light", themeSet: theme !== "light" || extra.themeSet === true, contrast: theme === "contrast" || theme === "contrastlight", motion: "full", ...extra.prefs });

/** A save as written by an older build: only the first set of fields, none of the later ones (story, quests, weekly, festival, ambient). */
export function oldSave(now = Date.now()) {
  return { v: 1, pages: 123456, runPages: 123456, lifePages: 123456, gems: 17, editions: 0, clicks: 321, gens: [12, 6, 2, 0, 0, 0, 0, 0], upgrades: ["eyes", "speed"], books: { "ash-and-ember": 2, "moon-cartographer": 1 }, opened: 4, codes: ["WELCOME"], ach: ["a1", "a2", "a4"], boostUntil: 0, daily: { last: "", streak: 0 }, lastSeen: now, sound: true, created: now - 864e5 };
}

/** A well-advanced save in the current format, so every screen has something to show. */
export function richSave(now = Date.now()) {
  const books = {};
  for (const id of ["ash-and-ember", "last-lighthouse", "letters-hollow", "study-shadows", "salt-road", "moon-cartographer", "clockwork-fox", "treaty-tide", "storm-singer", "phoenix-ledger", "book-of-books"]) books[id] = 1;
  books["salt-road"] = 3;
  return {
    v: 1, pages: 6.5e6, runPages: 2.4e7, lifePages: 3.1e7, gems: 140, editions: 2, clicks: 2600, gens: [60, 40, 25, 12, 6, 2, 0, 0],
    upgrades: ["eyes", "speed", "chairs", "memory"], books, opened: 12, codes: ["WELCOME"], ach: ["a1", "a2", "a4", "a7", "a10"], boostUntil: 0,
    daily: { last: "", streak: 3 }, story: { read: 4 }, lastSeen: now, sound: false, created: now - 6e8,
    quest: { day: "", clicks: 0, staff: 0, crates: 0, minutes: 0, claimed: [false, false, false], bonus: false },
    event: { key: "", tokens: 0, gift: "", clickAcc: 0, timeAcc: 0 }, weekly: { key: "", progress: 0, claimed: [false, false, false] },
    ambient: { on: false, volume: 0.5, mood: "auto" },
  };
}

let seeded = null; let nonce = 0;
/** Loads the app with a save and display settings already in place. save: "rich" | "old" | "none"; intro: true leaves the welcome unseen. */
export async function load(b, { query = "", theme = "light", save = "rich", intro = false, tourSeen = true, motion = "full", date = null } = {}) {
  // date: pretend it is this day (for example a day with no festival), by shifting Date.now() and new Date()
  const off = date ? new Date(date).getTime() - Date.now() : 0; const nowMs = Date.now() + off;
  if (seeded) await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: seeded }).catch(() => {});
  const n = ++nonce + "-" + Date.now();
  const items = { "bookingit.theme": JSON.stringify(prefsFor(theme, { themeSet: true, prefs: { motion } })) };
  if (save === "rich") items[SAVE_KEY] = JSON.stringify(richSave(nowMs));
  if (save === "old") items[SAVE_KEY] = JSON.stringify(oldSave(nowMs));
  if (!intro) items["bookingit-intro-v1"] = "1";
  if (tourSeen) items["bookingit-tour-v1"] = "1";
  const fake = off ? `(() => { const D = Date, o = ${off}; class F extends D { constructor(...a) { if (a.length === 0) super(D.now() + o); else super(...a); } static now() { return D.now() + o; } } window.Date = F; })();` : "";
  const source = fake + `(() => { try { if (sessionStorage.getItem("__seed") === ${JSON.stringify(n)}) return; sessionStorage.setItem("__seed", ${JSON.stringify(n)}); localStorage.clear(); const it = ${JSON.stringify(items)}; for (const k in it) localStorage.setItem(k, it[k]); } catch {} })()`;
  seeded = (await b.send("Page.addScriptToEvaluateOnNewDocument", { source })).result.identifier;
  return open(b, BASE + query);
}

/** Pointer events like a finger or mouse: move, press, then ALWAYS release. */
export async function click(b, x, y) {
  await b.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  try { await b.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await sleep(30); }
  finally { await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); }
}
export const center = (b, sel, pick = "") => b.ev(`(() => { const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); const e = els[${pick || 0}]; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
export async function clickSel(b, sel, pick) { await sleep(60); const c = await center(b, sel, pick); if (!c) throw new Error("not found: " + sel); await sleep(80); const c2 = await center(b, sel, pick); await click(b, c2.x, c2.y); }
export async function clickText(b, sel, text) {
  const c = await b.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.textContent.trim().toLowerCase().startsWith(${JSON.stringify(text.toLowerCase())}); }); if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (!c) throw new Error(`not found: ${sel} "${text}"`);
  await sleep(80); await click(b, c.x, c.y);
}

/** Opens a section by its name: the desktop tabs, the phone bottom bar, or the phone More sheet. Uses real pointer events. */
export async function goTab(b, name) {
  const w = await b.ev("innerWidth");
  const L = name.toLowerCase();
  if (w > 700) {
    if (L === "guide") return clickSel(b, `button[aria-label="How to play"]`);
    if (L === "settings") return clickSel(b, `button[aria-label="Settings"]`);
    return clickText(b, ".tabs button", name);
  }
  if (["shop", "library", "quests", "story"].includes(L)) return clickText(b, ".bottom-nav button", name);
  await clickText(b, ".bottom-nav button", "More"); await sleep(250);
  await clickText(b, ".sheet li button", L === "guide" ? "How to play" : name); await sleep(250);
}

/** Every screen the checks visit. setup() runs after the page has loaded. */
export const SCREENS = [
  { name: "home", setup: async () => {} },
  { name: "toasts", keepToasts: true, setup: async () => {} },
  { name: "library", setup: (b) => goTab(b, "Library") },
  { name: "codes", setup: (b) => goTab(b, "Codes") },
  { name: "quests", setup: (b) => goTab(b, "Quests") },
  { name: "story", setup: async (b) => { await goTab(b, "Story"); } },
  { name: "edition", setup: (b) => goTab(b, "Edition") },
  { name: "festival", query: "?event=winter", setup: (b) => goTab(b, "Festival") },
  { name: "guide", setup: (b) => goTab(b, "Guide") },
  { name: "settings", setup: (b) => goTab(b, "Settings") },
  { name: "rush", query: "?rush=1", setup: (b) => goTab(b, "Shop") },
  { name: "spooky", query: "?event=spooky", setup: (b) => goTab(b, "Library") },
  { name: "welcome", intro: true, save: "none", tourSeen: false, setup: async () => {} },
  { name: "tour", intro: false, setup: async (b) => { await goTab(b, "Guide"); await clickText(b, ".mini", "Take the tour"); await sleep(500); } },
  { name: "reveal", setup: async (b) => { await goTab(b, "Library"); await clickSel(b, ".crate .cta", 0); await sleep(1700); } },
  { name: "opening", setup: async (b) => { await goTab(b, "Library"); await clickSel(b, ".crate .cta", 0); await sleep(350); } },
];

/** Loads one screen, in a theme, at the current viewport. */
export async function showScreen(b, s, theme, extra = {}) {
  await load(b, { query: s.query ?? "", theme, date: s.query?.includes("event") ? null : (process.env.REALDATE ? null : "2027-01-20T12:20:00"), save: s.save ?? "rich", intro: s.intro ?? false, tourSeen: s.tourSeen ?? true, ...extra });
  await sleep(300);
  // messages from the seeded save (achievements unlocking) would cover the page; hide them except on the screen that checks them
  if (!s.keepToasts) await b.ev(`(() => { const st = document.createElement("style"); st.textContent = ".toasts{display:none !important}"; document.head.appendChild(st); })()`);
  await s.setup(b);
  await sleep(450);
}
export const viewport = (b, w, h = w < 600 ? 844 : 900) => b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
