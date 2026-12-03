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
  stdin: { contents: `export * from "./src/game/engine"; export * from "./src/game/data";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error",
});
const g = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log("  ok   ", name); } catch (e) { console.error("  FAIL ", name, "\n       ", e.message); process.exitCode = 1; } };
const NOW = 1_700_000_000_000;
const withPages = (s, pages) => ({ ...s, pages, runPages: pages, lifePages: pages });

console.log("content");
test("book ids, code names and achievement secret codes are consistent", () => {
  assert.equal(new Set(g.BOOKS.map((b) => b.id)).size, g.BOOKS.length);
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
  const one = { ...g.newSave(NOW), books: { "sleepy-dragon": 1 } };
  const two = { ...g.newSave(NOW), books: { "sleepy-dragon": 2 } };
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
  assert.match(g.redeem(s, "spooky", NOW).message, /expired/i);
  assert.equal(g.redeem(s, "spooky", NOW).save.gems, 0);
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
  const base = { ...g.newSave(NOW), gems: 7, books: { "sleepy-dragon": 1 }, gens: [5, 0, 0, 0, 0, 0, 0, 0], upgrades: ["eyes"], runPages: 999999, pages: 5 };
  assert.equal(g.rebirth(base), null);
  const r = g.rebirth({ ...base, runPages: 4e6 });
  assert.equal(r.editions, 2);
  assert.equal(r.pages, 0);
  assert.deepEqual(r.gens, [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(r.upgrades, []);
  assert.equal(r.gems, 7);
  assert.deepEqual(r.books, { "sleepy-dragon": 1 });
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
  const s = g.parseSave(JSON.stringify({ pages: "lots", gems: -5, gens: [3], books: { nope: 4, "sleepy-dragon": 2 }, upgrades: ["eyes", "fake"] }), NOW);
  assert.equal(s.pages, 0);
  assert.equal(s.gems, 0);
  assert.equal(s.gens[0], 3);
  assert.equal(s.gens.length, g.GENS.length);
  assert.deepEqual(s.books, { "sleepy-dragon": 2 });
  assert.deepEqual(s.upgrades, ["eyes"]);
});
test("a save survives a round trip", () => {
  const s = g.openCrate(withPages(g.newSave(NOW), 5000), "plain", () => 0.5).save;
  assert.deepEqual(g.parseSave(JSON.stringify(s), NOW), s);
});

console.log(`\n${passed} tests passed${process.exitCode ? ", some FAILED" : ""}`);
