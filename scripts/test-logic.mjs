// Tests for the pure game rules. Run with: npm test
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "bookworm-"));
const out = join(dir, "game.mjs");
await build({
  stdin: { contents: `export * from "./src/game/engine"; export * from "./src/game/data"; export * from "./src/game/events"; export * from "./src/game/moods"; export * from "./src/game/quests"; export * from "./src/game/story";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error",
});
const g = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });
g.live.enabled = false; // festivals and the Rush are tested explicitly below

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log("  ok   ", name); } catch (e) { console.error("  FAIL ", name, "\n       ", e.message); process.exitCode = 1; } };
const NOW = 1_700_000_000_000;
const withPages = (s, pages) => ({ ...s, pages, runPages: pages, lifePages: pages });

console.log("content");
test("book ids, code names and achievement secret codes are consistent", () => {
  assert.equal(new Set([...g.BOOKS, ...g.EVENT_BOOKS].map((b) => b.id)).size, g.BOOKS.length + g.EVENT_BOOKS.length);
  assert.equal(new Set(g.CODES.map((c) => c.code)).size, g.CODES.length);
  for (const r of g.RARITY_ORDER) assert.ok(g.BOOKS.some((b) => b.rarity === r), `no ${r} books`);
  for (const a of g.ACHIEVEMENTS) if (a.secretCode) assert.ok(g.CODES.some((c) => c.code === a.secretCode && c.status === "secret"));
});

console.log("earning");
test("a new game earns nothing per second, and 1 per click", () => {
  const d = g.derive(g.newSave(NOW), NOW);
  assert.equal(d.cps, 0);
  assert.equal(d.click, 1);
});
test("clicking adds pages and counts the click", () => {
  const { save, gained } = g.click(g.newSave(NOW), NOW);
  assert.equal(gained, 1);
  assert.equal(save.pages, 1);
  assert.equal(save.clicks, 1);
  assert.equal(save.lifePages, 1);
});
test("tick earns pages per second", () => {
  let s = g.newSave(NOW);
  s = g.buyGen(withPages(s, 15), 0, 1);
  const t = g.tick(s, 10, NOW);
  assert.ok(Math.abs(t.pages - 0.1 * 10) < 1e-9);
});

console.log("shop");
test("bulk cost equals buying one at a time", () => {
  let total = 0;
  for (let k = 0; k < 10; k++) total += g.GENS[1].baseCost * Math.pow(g.GEN_GROWTH, k);
  assert.ok(Math.abs(g.genCost(1, 0, 10) - total) <= 1);
});
test("cannot buy what you cannot afford; buying spends the right amount", () => {
  const s = g.newSave(NOW);
  assert.equal(g.buyGen(s, 0, 1), null);
  const b = g.buyGen(withPages(s, 20), 0, 1);
  assert.equal(b.gens[0], 1);
  assert.equal(b.pages, 5);
});
test("buy max spends as much as it can and never overspends", () => {
  for (const pages of [15, 99, 1000, 1e6, 3.3e9]) {
    for (let i = 0; i < g.GENS.length; i++) {
      const s = withPages(g.newSave(NOW), pages);
      const n = g.maxAffordable(s, i);
      assert.ok(n === 0 || g.genCost(i, 0, n) <= pages, `overspend at ${pages}/${i}`);
      assert.ok(g.genCost(i, 0, n + 1) > pages, `could afford one more at ${pages}/${i}`);
    }
  }
});
test("owning 10 of a helper doubles it", () => {
  const s = { ...g.newSave(NOW), gens: [10, 0, 0, 0, 0, 0, 0, 0] };
  assert.ok(Math.abs(g.derive(s, NOW).cps - 0.1 * 10 * 2) < 1e-9);
});
test("upgrades apply once", () => {
  let s = withPages(g.newSave(NOW), 1e4);
  s = g.buyUpgrade(s, "eyes");
  assert.equal(g.derive(s, NOW).click, 2);
  assert.equal(g.buyUpgrade(s, "eyes"), null);
  s = g.buyUpgrade(s, "chairs");
  assert.equal(g.derive(s, NOW).click, 2.5);
});

console.log("crates and books");
test("plain crate costs pages and gives a book; rolling 0 gives a common", () => {
  const s = withPages(g.newSave(NOW), 1000);
  const r = g.openCrate(s, "plain", () => 0);
  assert.equal(g.bookById(r.bookId).rarity, "common");
  assert.equal(r.save.pages, 0);
  assert.equal(r.isNew, true);
  assert.equal(g.openCrate(g.newSave(NOW), "plain", () => 0), null);
});
test("plain crate price rises with each crate", () => {
  assert.ok(g.plainCrateCost(10) > g.plainCrateCost(0));
});
test("gilded crate is never common and can be legendary", () => {
  const s = { ...g.newSave(NOW), gems: 100 };
  assert.notEqual(g.bookById(g.openCrate(s, "gilded", () => 0).bookId).rarity, "common");
  assert.equal(g.bookById(g.openCrate(s, "gilded", () => 0.9999).bookId).rarity, "legendary");
  assert.equal(g.openCrate({ ...g.newSave(NOW), gems: 39 }, "gilded", () => 0.5), null);
});
test("books add a bonus and duplicates add more", () => {
  const one = { ...g.newSave(NOW), books: { "ash-and-ember": 1 } };
  const two = { ...g.newSave(NOW), books: { "ash-and-ember": 2 } };
  assert.ok(Math.abs(g.derive(one, NOW).bookBonus - 0.01) < 1e-9);
  assert.ok(Math.abs(g.derive(two, NOW).bookBonus - 0.0125) < 1e-9);
});

console.log("codes");
test("codes ignore case and spaces, and can only be used once", () => {
  const s = g.newSave(NOW);
  const r = g.redeem(s, "  welcome ", NOW);
  assert.equal(r.ok, true);
  assert.equal(r.save.pages, 500);
  const again = g.redeem(r.save, "WELCOME", NOW);
  assert.equal(again.ok, false);
  assert.match(again.message, /already/i);
});
test("bad, empty and expired codes are rejected with a reason", () => {
  const s = g.newSave(NOW);
  assert.match(g.redeem(s, "nope", NOW).message, /doesn't exist/i);
  assert.match(g.redeem(s, "   ", NOW).message, /type a code/i);
  assert.match(g.redeem(s, "launch", NOW).message, /expired/i);
  assert.equal(g.redeem(s, "launch", NOW).save.gems, 0);
});
test("gem and boost codes pay out; a boost doubles pages", () => {
  let r = g.redeem(g.newSave(NOW), "BOOKWORM", NOW);
  assert.equal(r.save.gems, 10);
  r = g.redeem(r.save, "READMORE", NOW);
  assert.equal(r.save.boostUntil, NOW + 15 * 60000);
  assert.equal(g.derive(r.save, NOW).click, 2);
  assert.equal(g.derive(r.save, NOW + 16 * 60000).click, 1);
});
test("page codes scale with your production", () => {
  const s = { ...g.newSave(NOW), gens: [0, 100, 0, 0, 0, 0, 0, 0] };
  const cps = g.derive(s, NOW).cps;
  const r = g.redeem(s, "CHAPTER1", NOW);
  assert.ok(Math.abs(r.pages - cps * 60 * 30) < 1e-6);
});

console.log("daily reward");
test("claim once a day, continue a streak, reset after a missed day", () => {
  let s = g.newSave(NOW);
  const d1 = g.claimDaily(s, "2026-03-01", NOW);
  assert.equal(d1.day, 0);
  assert.equal(g.claimDaily(d1.save, "2026-03-01", NOW), null);
  const d2 = g.claimDaily(d1.save, "2026-03-02", NOW);
  assert.equal(d2.day, 1);
  const d4 = g.claimDaily(d2.save, "2026-03-05", NOW);
  assert.equal(d4.day, 0);
  assert.equal(d4.save.daily.streak, 1);
});
test("the weekly track wraps after day 7 and crosses month ends", () => {
  let s = g.newSave(NOW);
  const days = ["2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05"];
  const seen = [];
  for (const d of days) { const r = g.claimDaily(s, d, NOW); seen.push(r.day); s = r.save; }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 0]);
  assert.equal(s.daily.streak, 8);
});

console.log("editions");
test("a New Edition needs 1M pages, then resets progress but keeps the collection", () => {
  const base = { ...g.newSave(NOW), gems: 7, books: { "ash-and-ember": 1 }, gens: [5, 0, 0, 0, 0, 0, 0, 0], upgrades: ["eyes"], runPages: 999999, pages: 5 };
  assert.equal(g.rebirth(base), null);
  const r = g.rebirth({ ...base, runPages: 4e6 });
  assert.equal(r.editions, 2);
  assert.equal(r.pages, 0);
  assert.deepEqual(r.gens, [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(r.upgrades, []);
  assert.equal(r.gems, 7);
  assert.deepEqual(r.books, { "ash-and-ember": 1 });
  assert.ok(Math.abs(g.derive(r, NOW).editionMult - 1.2) < 1e-9);
});

console.log("achievements");
test("achievements unlock once and pay gems", () => {
  let s = { ...g.newSave(NOW), clicks: 1 };
  const a = g.checkAchievements(s, NOW);
  assert.deepEqual(a.unlocked.map((x) => x.id), ["a1"]);
  assert.equal(a.save.gems, 1);
  assert.equal(g.checkAchievements(a.save, NOW).unlocked.length, 0);
});

console.log("offline progress");
test("away time earns half rate, capped at 2 hours, ignoring short absences", () => {
  const s = { ...g.newSave(NOW), gens: [0, 100, 0, 0, 0, 0, 0, 0], lastSeen: NOW - 3600e3 };
  const cps = g.derive(s, 0).cps;
  assert.ok(Math.abs(g.offlineEarnings(s, NOW).pages - cps * 3600 * 0.5) < 1e-6);
  const long = g.offlineEarnings({ ...s, lastSeen: NOW - 100 * 3600e3 }, NOW);
  assert.ok(Math.abs(long.pages - cps * 7200 * 0.5) < 1e-6);
  assert.equal(g.offlineEarnings({ ...s, lastSeen: NOW - 30e3 }, NOW).pages, 0);
});

console.log("saving");
test("a damaged or partial save never crashes and is repaired", () => {
  assert.equal(g.parseSave("not json", NOW).pages, 0);
  assert.equal(g.parseSave(null, NOW).gens.length, g.GENS.length);
  const s = g.parseSave(JSON.stringify({ pages: "lots", gems: -5, gens: [3], books: { nope: 4, "ash-and-ember": 2 }, upgrades: ["eyes", "fake"] }), NOW);
  assert.equal(s.pages, 0);
  assert.equal(s.gems, 0);
  assert.equal(s.gens[0], 3);
  assert.equal(s.gens.length, g.GENS.length);
  assert.deepEqual(s.books, { "ash-and-ember": 2 });
  assert.deepEqual(s.upgrades, ["eyes"]);
});
test("a save survives a round trip", () => {
  const s = g.openCrate(withPages(g.newSave(NOW), 5000), "plain", () => 0.5).save;
  assert.deepEqual(g.parseSave(JSON.stringify(s), NOW), s);
});


// ---------- festivals, the Reading Rush and guidance ----------
const D = (y, m, d, h = 12, mi = 30, s = 0) => new Date(y, m - 1, d, h, mi, s).getTime();
const liveOn = (fn) => { g.live.enabled = true; try { fn(); } finally { g.live.enabled = false; g.live.override = null; g.live.forceRush = false; } };

console.log("festivals");
test("every festival has 4 books, a code, and a sensible window", () => {
  for (const e of g.EVENTS) {
    assert.equal(e.books.length, 4, e.id);
    assert.ok(e.code === e.code.toUpperCase() && e.bonus > 0);
    assert.ok(e.books.every((b, i) => i === 0 || b.cost > e.books[i - 1].cost), e.id + " costs should rise");
  }
});
test("the calendar picks the right festival, including across new year", () => {
  liveOn(() => {
    assert.equal(g.currentEvent(D(2026, 12, 3)).def.id, "winter");
    assert.equal(g.currentEvent(D(2026, 12, 3)).key, "winter-2026");
    assert.equal(g.currentEvent(D(2027, 1, 3)).key, "winter-2026"); // still last year's festival
    assert.equal(g.currentEvent(D(2027, 1, 6, 23, 59)).def.id, "winter"); // last day, inclusive
    assert.equal(g.currentEvent(D(2027, 1, 7)), null);
    assert.equal(g.currentEvent(D(2026, 10, 20)).def.id, "spooky");
    assert.equal(g.currentEvent(D(2026, 11, 10)).def.id, "cozy");
    assert.equal(g.currentEvent(D(2026, 8, 31, 23, 59)).def.id, "summer");
    assert.equal(g.currentEvent(D(2026, 9, 1, 0, 0)).def.id, "school");
  });
});
test("between festivals it points at the next one", () => {
  liveOn(() => {
    const n = g.nextEvent(D(2027, 1, 20));
    assert.equal(n.def.id, "love");
    assert.equal(n.startsAt, D(2027, 2, 8, 0, 0));
    assert.equal(g.nextEvent(D(2026, 12, 20)).def.id, "love"); // after winter wraps into the new year
  });
});
test("a festival boosts pages, and offline time ignores it", () => {
  const s = { ...g.newSave(0), gens: [0, 100, 0, 0, 0, 0, 0, 0], lastSeen: D(2026, 12, 3, 12, 30) - 3600e3 };
  const at = D(2026, 12, 3, 12, 30);
  const plain = g.derive(s, at, false).cps;
  liveOn(() => {
    const d = g.derive(s, at);
    assert.ok(Math.abs(d.cps - plain * 1.25) < 1e-6);
    assert.equal(d.eventMult, 1.25);
    assert.ok(Math.abs(g.offlineEarnings(s, at).pages - plain * 3600 * 0.5) < 1e-6);
  });
});
test("a festival previews by name for demos and links", () => {
  liveOn(() => { g.live.override = "spooky"; assert.equal(g.currentEvent(D(2026, 5, 5)).def.id, "spooky"); });
});

console.log("reading rush");
test("the first five minutes of every hour are doubled", () => {
  liveOn(() => {
    assert.equal(g.rushStatus(D(2026, 5, 5, 14, 0, 0)).active, true);
    assert.equal(g.rushStatus(D(2026, 5, 5, 14, 4, 59)).active, true);
    assert.equal(g.rushStatus(D(2026, 5, 5, 14, 2, 0)).seconds, 180);
    const off = g.rushStatus(D(2026, 5, 5, 14, 5, 0));
    assert.equal(off.active, false);
    assert.equal(off.seconds, 3300); // 55 minutes to the next one
    const s = g.newSave(0);
    assert.equal(g.derive(s, D(2026, 5, 5, 14, 1, 0)).click, 2);
    assert.equal(g.derive(s, D(2026, 5, 5, 14, 30, 0)).click, 1);
  });
});
test("rush stacks with a gem boost", () => {
  liveOn(() => {
    const at = D(2026, 5, 5, 14, 1, 0);
    const s = { ...g.newSave(0), boostUntil: at + 60000 };
    assert.equal(g.derive(s, at).click, 4);
  });
});

console.log("festival tokens and shop");
test("tokens come from clicks and from time, only during a festival", () => {
  liveOn(() => {
    const at = D(2026, 12, 3);
    let s = g.syncEvent(g.newSave(0), at);
    for (let i = 0; i < 50; i++) s = g.click(s, at).save;
    assert.equal(s.event.tokens, 2); // 1 per 25 clicks
    s = g.tick(s, 90, at);
    assert.equal(s.event.tokens, 3); // +1 per 90 seconds
    let off = g.newSave(0);
    for (let i = 0; i < 50; i++) off = g.click(off, D(2027, 1, 20)).save;
    assert.equal(off.event.tokens, 0);
  });
});
test("a new festival starts a fresh wallet", () => {
  liveOn(() => {
    const winter = { ...g.newSave(0), event: { key: "winter-2026", tokens: 99, gift: "x", clickAcc: 3, timeAcc: 4 } };
    assert.equal(g.syncEvent(winter, D(2026, 12, 20)).event.tokens, 99);
    const spooky = g.syncEvent(winter, D(2027, 10, 20));
    assert.equal(spooky.event.key, "spooky-2027");
    assert.equal(spooky.event.tokens, 0);
  });
});
test("festival books can only be bought during their festival, with tokens, once", () => {
  liveOn(() => {
    const at = D(2026, 12, 3);
    const rich = { ...g.newSave(0), event: { key: "winter-2026", tokens: 100, gift: "", clickAcc: 0, timeAcc: 0 } };
    assert.equal(g.buyEventBook({ ...rich, event: { ...rich.event, tokens: 59 } }, "ev-winter-1", at), null);
    const b = g.buyEventBook(rich, "ev-winter-1", at);
    assert.equal(b.event.tokens, 40);
    assert.equal(b.books["ev-winter-1"], 1);
    assert.equal(g.buyEventBook(b, "ev-winter-1", at), null); // already owned
    assert.equal(g.buyEventBook(rich, "ev-spooky-1", at), null); // wrong festival
    assert.equal(g.buyEventBook(rich, "ev-winter-1", D(2027, 1, 20)), null); // no festival on
  });
});
test("festival books keep their bonus after the festival, and a full set adds more", () => {
  const all = Object.fromEntries(g.EVENTS[0].books.map((b) => [b.id, 1]));
  const part = { ...g.newSave(0), books: { "ev-winter-1": 1, "ev-winter-2": 1 } };
  assert.ok(Math.abs(g.derive(part, D(2027, 6, 1), false).bookBonus - 0.08) < 1e-9);
  const full = { ...g.newSave(0), books: all };
  assert.ok(Math.abs(g.derive(full, D(2027, 6, 1), false).bookBonus - (0.16 + 0.2)) < 1e-9);
});
test("the daily festival gift works once a day", () => {
  liveOn(() => {
    const at = D(2026, 12, 3);
    let s = g.syncEvent(g.newSave(0), at);
    assert.equal(g.eventGiftReady(s, "2026-12-03", at), true);
    s = g.claimEventGift(s, "2026-12-03", at);
    assert.equal(s.event.tokens, 15);
    assert.equal(g.claimEventGift(s, "2026-12-03", at), null);
    assert.equal(g.claimEventGift(s, "2026-12-04", at).event.tokens, 30);
    assert.equal(g.eventGiftReady(s, "2026-12-04", D(2027, 1, 20)), false);
  });
});
test("a festival boost costs tokens and adds 10 minutes of 2x", () => {
  liveOn(() => {
    const at = D(2026, 12, 3);
    const s = { ...g.newSave(0), event: { key: "winter-2026", tokens: 40, gift: "", clickAcc: 0, timeAcc: 0 } };
    const b = g.buyEventBoost(s, at);
    assert.equal(b.event.tokens, 0);
    assert.equal(b.boostUntil, at + 600000);
    assert.equal(g.buyEventBoost(b, at), null);
  });
});

console.log("festival codes");
test("a festival code works during its festival, once per year, then expires", () => {
  liveOn(() => {
    const at = D(2026, 12, 3);
    const r = g.redeem(g.newSave(0), "winterreads", at);
    assert.equal(r.ok, true);
    assert.equal(r.save.gems, 40);
    assert.equal(g.redeem(r.save, "WINTERREADS", at).ok, false);
    assert.equal(g.redeem(r.save, "WINTERREADS", D(2027, 12, 2)).ok, true); // next year it works again
    const late = g.redeem(g.newSave(0), "WINTERREADS", D(2027, 3, 1));
    assert.equal(late.ok, false);
    assert.match(late.message, /expired.*Winter Reading Festival/i);
    assert.match(g.redeem(g.newSave(0), "SPOOKYREADS", at).message, /expired/i);
  });
});

console.log("guidance");
test("the goal guide walks a new player through the game", () => {
  let s = g.newSave(0);
  assert.equal(g.nextGoal(s).id, "read");
  s = { ...s, clicks: 10 };
  assert.equal(g.nextGoal(s).id, "hire");
  s = { ...s, gens: [1, 0, 0, 0, 0, 0, 0, 0] };
  assert.equal(g.nextGoal(s).id, "grow");
  s = { ...s, lifePages: 1500 };
  assert.equal(g.nextGoal(s).id, "crate");
  s = { ...s, opened: 1 };
  assert.equal(g.nextGoal(s).id, "code");
  s = { ...s, codes: ["WELCOME"] };
  assert.equal(g.nextGoal(s).id, "daily");
  s = { ...s, daily: { last: "2026-01-01", streak: 1 } };
  assert.equal(g.nextGoal(s).id, "edition");
  assert.equal(g.nextGoal({ ...s, runPages: 2e6 }).id, "publish");
  assert.equal(g.nextGoal({ ...s, editions: 1 }).id, "collect");
});

// ---------- the weekly library event ----------
console.log("weekly event");
/** A Wednesday noon in a week whose goal is the given kind. */
const weekWith = (metric) => {
  for (let day = 5; day < 5 + 7 * 12; day += 7) {
    const at = D(2026, 1, day + 2); // Wednesday
    if (g.weeklyEvent(at).metric === metric) return at;
  }
  throw new Error("no week for " + metric);
};
test("a week runs Monday to Sunday in local time", () => {
  assert.equal(g.weekKey(D(2026, 12, 3)), "2026-11-30"); // a Thursday
  assert.equal(g.weekKey(D(2026, 11, 30, 0, 0, 0)), "2026-11-30"); // Monday at midnight starts the new week
  assert.equal(g.weekKey(D(2026, 11, 29, 23, 59, 59)), "2026-11-23"); // Sunday night still belongs to the old one
  assert.equal(g.weekEnd(D(2026, 12, 3)), D(2026, 12, 7, 0, 0, 0));
  assert.equal(g.weekKey(D(2027, 1, 2)), "2026-12-28"); // a week that spans new year
});
test("the goal is the same all week and changes every Monday", () => {
  const mon = D(2026, 12, 7, 0, 0, 0);
  assert.equal(g.weeklyEvent(D(2026, 12, 7, 9)).id, g.weeklyEvent(D(2026, 12, 13, 23, 59)).id);
  assert.notEqual(g.weeklyEvent(mon).id, g.weeklyEvent(mon - 1000).id);
  const seen = new Set();
  for (let w = 0; w < 4; w++) seen.add(g.weeklyEvent(D(2026, 3, 2 + 7 * w, 12)).id);
  assert.equal(seen.size, g.WEEKLY.length); // every goal comes round
});
test("only the actions that match this week's goal count", () => {
  const reads = weekWith("clicks"), staff = weekWith("staff"), crates = weekWith("crates"), minutes = weekWith("minutes");
  let s = g.click(g.newSave(0), reads).save;
  assert.equal(s.weekly.progress, 1);
  assert.equal(g.click(g.newSave(0), staff).save.weekly.progress, 0); // wrong week for reads
  const rich = { ...g.newSave(0), pages: 1e6 };
  assert.equal(g.buyGen(rich, 0, 5, staff).weekly.progress, 5);
  assert.equal(g.buyGen(rich, 0, 5, reads).weekly.progress, 0);
  assert.equal(g.openCrate(rich, "plain", () => 0, crates).save.weekly.progress, 1);
  assert.equal(g.openCrate(rich, "plain", () => 0, reads).save.weekly.progress, 0);
  const t6 = g.tick(g.newSave(0), 3, minutes);
  assert.ok(Math.abs(t6.weekly.progress - 3 / 60) < 1e-9);
  assert.equal(g.tick(g.newSave(0), 3, reads).weekly.progress, 0);
});
test("progress starts over when a new week begins", () => {
  const reads = weekWith("clicks");
  let s = { ...g.newSave(0), weekly: { key: g.weekKey(reads), progress: 900, claimed: [true, false, false] } };
  assert.equal(g.click(s, reads).save.weekly.progress, 901);
  const nextWeek = reads + 7 * 864e5;
  const fresh = g.syncWeekly(s, nextWeek);
  assert.equal(fresh.weekly.progress, 0);
  assert.deepEqual(fresh.weekly.claimed, [false, false, false]);
});
test("milestones pay out once, in order, and only when reached", () => {
  const at = weekWith("clicks");
  const [a, b, c] = g.weeklyEvent(at).targets;
  const base = { ...g.newSave(0), weekly: { key: g.weekKey(at), progress: 0, claimed: [false, false, false] } };
  assert.equal(g.claimWeekly(base, 0, at), null); // not reached
  const s1 = { ...base, weekly: { ...base.weekly, progress: a } };
  assert.equal(g.weeklyClaimable(s1, at), 1);
  const r1 = g.claimWeekly(s1, 0, at);
  assert.equal(r1.save.gems, 15);
  assert.equal(g.claimWeekly(r1.save, 0, at), null); // once only
  assert.equal(g.weeklyClaimable(r1.save, at), 0);
  const s2 = { ...r1.save, weekly: { ...r1.save.weekly, progress: b } };
  const r2 = g.claimWeekly(s2, 1, at);
  assert.equal(r2.save.gems, 45);
  assert.equal(r2.save.boostUntil, at + 20 * 60000);
  assert.equal(g.claimWeekly(s2, 2, at), null); // third not reached yet
  assert.equal(g.claimWeekly(s2, 3, at), null); // no such tier
  assert.equal(g.claimWeekly(s2, -1, at), null);
  const s3 = { ...r2.save, weekly: { ...r2.save.weekly, progress: c } };
  const r3 = g.claimWeekly(s3, 2, at, () => 0.5);
  assert.equal(r3.save.gems, 105); // 15 + 30 + 60
  assert.ok(r3.crate, "the top reward includes a free crate");
  assert.notEqual(g.bookById(r3.crate.bookId).rarity, "common"); // Gilded Reliquaries never hold commons
  assert.equal(r3.save.books[r3.crate.bookId], 1);
  assert.equal(r3.save.opened, 1);
});
test("an unclaimed reward does not carry into next week", () => {
  const at = weekWith("clicks");
  const [a] = g.weeklyEvent(at).targets;
  const s = { ...g.newSave(0), weekly: { key: g.weekKey(at), progress: a, claimed: [false, false, false] } };
  assert.equal(g.weeklyClaimable(s, at), 1);
  assert.equal(g.weeklyClaimable(s, at + 7 * 864e5), 0);
});
test("weekly progress survives saving, and bad data is repaired", () => {
  const at = weekWith("clicks");
  const s = { ...g.newSave(0), weekly: { key: g.weekKey(at), progress: 321, claimed: [true, false, true] } };
  assert.deepEqual(g.parseSave(JSON.stringify(s), 0).weekly, s.weekly);
  const bad = g.parseSave(JSON.stringify({ weekly: { key: 5, progress: "lots", claimed: ["yes", 1] } }), 0);
  assert.deepEqual(bad.weekly, { key: "", progress: 0, claimed: [false, false, false] });
});
test("the new codes work", () => {
  assert.equal(g.redeem(g.newSave(0), "nightshift", NOW).save.gems, 20);
  assert.equal(g.redeem({ ...g.newSave(0), gens: [0, 100, 0, 0, 0, 0, 0, 0] }, "INKWELL", NOW).ok, true);
  assert.equal(g.redeem(g.newSave(0), "plottwist", NOW).save.boostUntil, NOW + 20 * 60000);
  assert.equal(g.redeem(g.newSave(0), "bookish", NOW).save.gems, 15);
});

// ---------- sound moods ----------
console.log("sound moods");
test("the hour of the day picks the mood", () => {
  const expect = { 0: "midnight", 4: "midnight", 5: "dawn", 10: "dawn", 11: "daylight", 16: "daylight", 17: "hearth", 20: "hearth", 21: "midnight", 23: "midnight" };
  for (const [h, id] of Object.entries(expect)) assert.equal(g.timeMood(+h), id, "hour " + h);
});
test("auto mode follows a festival, otherwise the clock", () => {
  assert.equal(g.autoMood(D(2026, 12, 3, 14), "winter"), "winter"); // a festival wins over the hour
  assert.equal(g.autoMood(D(2026, 12, 3, 14), null), "daylight");
  assert.equal(g.autoMood(D(2026, 12, 3, 23), null), "midnight");
  assert.equal(g.autoMood(D(2026, 12, 3, 14), "not-a-festival"), "daylight");
});
test("every festival has its own mood, and the mood data is sane", () => {
  for (const e of g.EVENTS) assert.ok(g.MOODS.some((m) => m.id === e.id), "no mood for " + e.id);
  assert.equal(new Set(g.MOOD_IDS).size, g.MOODS.length);
  for (const m of g.MOODS) {
    assert.ok(m.root >= 36 && m.root <= 62, m.id + " root");
    assert.ok(m.scale.length >= 5 && m.scale.every((n, i) => n >= 0 && n <= 12 && (i === 0 || n > m.scale[i - 1])), m.id + " scale");
    assert.ok(m.chord.length >= 3 && m.chord.every((n) => n >= 0 && n <= 24), m.id + " chord");
    assert.ok(m.hush >= 0 && m.hush <= 1 && m.warmth >= 300 && m.warmth <= 4000, m.id + " tone");
    for (const r of Object.values(m.events)) assert.ok(r >= 0 && r <= 60, m.id + " event rate");
    for (const b of Object.values(m.beds)) assert.ok(b >= 0 && b <= 1, m.id + " bed level");
    assert.ok(Object.keys(m.events).length > 0 || Object.keys(m.beds).length > 0, m.id + " has something to hear");
  }
  assert.equal(g.moodById("nope").id, "daylight"); // unknown ids fall back safely
});
test("ambient settings default to off, survive saving, and bad values are repaired", () => {
  const s = g.newSave(0);
  assert.deepEqual(s.ambient, { on: false, volume: 0.5, mood: "auto" });
  const saved = { ...s, ambient: { on: true, volume: 0.8, mood: "spooky" } };
  assert.deepEqual(g.parseSave(JSON.stringify(saved), 0).ambient, saved.ambient);
  const bad = g.parseSave(JSON.stringify({ ambient: { on: "yes", volume: 9, mood: "disco" } }), 0).ambient;
  assert.deepEqual(bad, { on: false, volume: 1, mood: "auto" });
  assert.equal(g.parseSave(JSON.stringify({ ambient: { volume: -3 } }), 0).ambient.volume, 0);
  assert.equal(g.parseSave("{}", 0).ambient.mood, "auto"); // saves from before this feature
});

// ---------- daily quests and streaks ----------
console.log("daily quests and streaks");
const Q1 = D(2026, 6, 10, 12), Q2 = D(2026, 6, 11, 12);
test("quests are three different kinds, the same all day, and change by date", () => {
  const a = g.dailyQuests("2026-06-10");
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((q) => q.metric)).size, 3);
  assert.deepEqual(g.dailyQuests("2026-06-10"), a);
  const days = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(g.dailyQuests("2026-07-" + String(i + 1).padStart(2, "0")))));
  assert.ok(days.size > 10, "quests should vary from day to day");
});
test("every kind of action is counted", () => {
  let s = g.newSave(Q1);
  s = g.click(s, Q1).save;
  s = g.tick(s, 60, Q1);
  s = g.buyGen({ ...s, pages: 1e9 }, 0, 2, Q1);
  s = g.openCrate({ ...s, pages: 1e9 }, "plain", () => 0.1, Q1).save;
  assert.deepEqual([s.quest.clicks, Math.round(s.quest.minutes), s.quest.staff, s.quest.crates], [1, 1, 2, 1]);
});
test("a finished quest can be claimed once, an unfinished one cannot", () => {
  const def = g.dailyQuests("2026-06-10")[0];
  let s = g.syncQuests(g.newSave(Q1), Q1);
  assert.equal(g.questState(s, Q1).done[0], false);
  s = { ...s, quest: { ...s.quest, [def.metric]: def.target - 1 } };
  assert.equal(g.questState(s, Q1).done[0], false);
  s = { ...s, quest: { ...s.quest, [def.metric]: def.target } };
  assert.equal(g.questState(s, Q1).done[0], true);
  assert.equal(g.questsClaimable(s, Q1), 1);
  const r = g.claimQuest(s, 0, Q1);
  assert.ok(r && r.save.gems === 2);
  assert.equal(g.claimQuest(r.save, 0, Q1), null, "no double claim");
  assert.equal(g.claimQuest(s, 1, Q1), null, "unfinished quest can't be claimed");
  assert.equal(g.claimQuest(s, 3, Q1), null);
});
test("the bonus needs all three quests claimed, and pays once", () => {
  let s = g.syncQuests(g.newSave(Q1), Q1);
  s = { ...s, quest: { ...s.quest, clicks: 1e4, staff: 1e4, crates: 1e4, minutes: 1e4 } };
  assert.equal(g.claimQuestBonus(s, Q1), null);
  for (let i = 0; i < 3; i++) s = g.claimQuest(s, i, Q1).save;
  assert.equal(g.questsClaimable(s, Q1), 1);
  const b = g.claimQuestBonus(s, Q1);
  assert.ok(b && b.save.gems === s.gems + g.QUEST_BONUS.gems && b.save.boostUntil > Q1);
  assert.equal(g.claimQuestBonus(b.save, Q1), null);
});
test("progress starts over on a new day", () => {
  let s = g.click(g.newSave(Q1), Q1).save;
  assert.equal(s.quest.clicks, 1);
  s = g.click(s, Q2).save;
  assert.equal(s.quest.clicks, 1);
  assert.equal(s.quest.day, "2026-06-11");
});
test("quest progress survives saving, and old saves without it still load", () => {
  const s = g.click(g.newSave(Q1), Q1).save;
  assert.equal(g.parseSave(JSON.stringify(s), Q1).quest.clicks, 1);
  const old = JSON.parse(JSON.stringify(g.newSave(Q1))); delete old.quest;
  assert.deepEqual(g.parseSave(JSON.stringify(old), Q1).quest.claimed, [false, false, false]);
});
test("streak info: alive after yesterday, broken after a gap", () => {
  let s = g.newSave(Q1);
  assert.deepEqual(g.streakInfo(s, "2026-06-10"), { days: 0, claimedToday: false, alive: false });
  s = g.claimDaily(s, "2026-06-10", Q1).save;
  assert.deepEqual(g.streakInfo(s, "2026-06-10"), { days: 1, claimedToday: true, alive: true });
  assert.deepEqual(g.streakInfo(s, "2026-06-11"), { days: 1, claimedToday: false, alive: true });
  assert.deepEqual(g.streakInfo(s, "2026-06-13"), { days: 0, claimedToday: false, alive: false });
});

// ---------- the story ----------
console.log("story");
test("chapters are in order, open with more lifetime pages, and the first is open from the start", () => {
  assert.equal(g.CHAPTERS.length, 10);
  g.CHAPTERS.forEach((c, i) => {
    assert.equal(c.id, i + 1);
    assert.ok(c.title && c.teaser && c.text.length >= 2 && c.text.every((p) => p.length > 40), "chapter " + c.id + " has text");
    if (i > 0) assert.ok(c.at > g.CHAPTERS[i - 1].at, "thresholds rise");
  });
  assert.equal(g.storyUnlocked(g.newSave(0)), 1);
  assert.equal(g.storyUnlocked({ ...g.newSave(0), lifePages: 300 }), 2);
  assert.equal(g.storyUnlocked({ ...g.newSave(0), lifePages: 299 }), 1);
  assert.equal(g.storyUnlocked({ ...g.newSave(0), lifePages: 1e15 }), 10);
});
test("reading a chapter pays its gems once and moves on to the next", () => {
  let s = { ...g.newSave(0), lifePages: 400 };
  assert.equal(g.storyUnread(s), 2);
  const a = g.readChapter(s);
  assert.equal(a.chapter.id, 1);
  assert.equal(a.save.gems, 3);
  assert.equal(g.storyUnread(a.save), 1);
  const b = g.readChapter(a.save);
  assert.equal(b.chapter.id, 2);
  assert.equal(b.save.gems, 6);
  assert.equal(g.readChapter(b.save), null, "chapter 3 is still locked");
  assert.equal(g.nextChapter(b.save).id, 3);
});
test("a new edition does not take chapters away, and progress survives saving", () => {
  let s = { ...g.newSave(0), lifePages: 5e6, runPages: 5e6, pages: 5e6 };
  s = g.rebirth(s);
  assert.ok(g.storyUnlocked(s) >= 6, "lifetime pages are kept");
  s = { ...s, story: { read: 4 } };
  assert.equal(g.parseSave(JSON.stringify(s), 0).story.read, 4);
  assert.equal(g.parseSave(JSON.stringify({ story: { read: 999 } }), 0).story.read, 10);
  assert.equal(g.parseSave(JSON.stringify({ story: { read: "x" } }), 0).story.read, 0);
  assert.equal(g.parseSave("{}", 0).story.read, 0); // saves from before the story
});

// ---------- shelves ----------
console.log("shelves");
test("there are 36 books, and every one sits on exactly one shelf", () => {
  assert.equal(g.BOOKS.length, 36);
  const onShelves = g.SHELVES.flatMap((sh) => sh.books);
  assert.equal(onShelves.length, 36);
  assert.equal(new Set(onShelves).size, 36);
  for (const id of onShelves) assert.ok(g.BOOKS.some((b) => b.id === id), "unknown book " + id);
  for (const sh of g.SHELVES) { assert.equal(sh.books.length, 4); assert.ok(sh.bonus > 0 && sh.bonus <= 0.2); }
  for (const r of g.RARITY_ORDER) assert.ok(g.BOOKS.filter((b) => b.rarity === r).length >= 4, r);
});
test("a shelf adds its bonus only when all four books are owned", () => {
  const sh = g.SHELVES[0];
  const own = (ids) => ({ ...g.newSave(0), books: Object.fromEntries(ids.map((id) => [id, 1])) });
  const base = (ids) => g.derive(own(ids), 0).bookBonus;
  const three = base(sh.books.slice(0, 3)), four = base(sh.books);
  const single = (id) => g.derive(own([id]), 0).bookBonus;
  const sum = (ids) => ids.reduce((a, id) => a + single(id), 0);
  assert.ok(Math.abs(three - sum(sh.books.slice(0, 3))) < 1e-9, "three books: no set bonus");
  assert.ok(Math.abs(four - (sum(sh.books) + sh.bonus)) < 1e-9, "four books: set bonus added");
  assert.equal(g.shelvesComplete(own(sh.books)), 1);
  assert.equal(g.shelvesComplete(own(sh.books.slice(0, 3))), 0);
});
test("the legend shelf pays the most, and completing shelves earns achievements", () => {
  const legends = g.SHELVES.find((x) => x.id === "the-legends");
  assert.ok(g.SHELVES.every((x) => x === legends || x.bonus < legends.bonus));
  assert.ok(legends.books.every((id) => g.bookById(id).rarity === "legendary"));
  const books = Object.fromEntries(g.SHELVES.slice(0, 5).flatMap((x) => x.books).map((id) => [id, 1]));
  const r = g.checkAchievements({ ...g.newSave(0), books }, 0);
  assert.ok(r.unlocked.some((a) => a.id === "a17") && r.unlocked.some((a) => a.id === "a18"));
});
test("new books can be found in crates, and saves keep them", () => {
  const rng = (v) => () => v;
  const rich = { ...g.newSave(0), pages: 1e9 };
  const found = new Set();
  for (let i = 0; i < 40; i++) found.add(g.openCrate(rich, "plain", rng(i / 40), NOW).bookId);
  assert.ok(found.size >= 8, "crates give a spread of books");
  const s = { ...g.newSave(0), books: { "the-unwritten": 2, "mixtape-summer": 1, nope: 5 } };
  assert.deepEqual(g.parseSave(JSON.stringify(s), 0).books, { "the-unwritten": 2, "mixtape-summer": 1 });
});

console.log(`\n${passed} tests passed${process.exitCode ? ", some FAILED" : ""}`);
