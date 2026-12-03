import { BOOKS, SHELVES, shelfComplete, type Ach } from "./data";
import { ambient } from "./ambient";
import * as E from "./engine";
import { EVENTS, WEEKLY_REWARDS, currentEvent, live, nextEvent, rushStatus, weekEnd, weeklyEvent, type ActiveEvent, type GameEvent, type WeeklyDef } from "./events";
import { autoMood, moodById, type MoodId } from "./moods";
import { play } from "./sfx";
import { readChapter, storyUnlocked } from "./story";
import type { Derived, Save } from "./types";

const KEY = "bookworm-tycoon-save-v1";
const INTRO_KEY = "bookingit-intro-v1";
const TOUR_KEY = "bookingit-tour-v1";

export interface Toast { id: number; text: string; kind: "good" | "info" | "bad" }
export interface Reveal { bookId: string; isNew: boolean; copies: number; crate: "plain" | "gilded" }
export interface Welcome { pages: number; seconds: number }
export interface Snapshot {
  s: Save;
  d: Derived;
  now: number;
  toasts: Toast[];
  reveal: Reveal | null;
  welcome: Welcome | null;
  ev: ActiveEvent | null;
  next: { def: GameEvent; startsAt: number } | null;
  rush: { active: boolean; seconds: number };
  week: { def: WeeklyDef; endsAt: number };
  mood: { id: MoodId; name: string; playing: boolean }; // the ambient sound that is (or would be) playing
  preview: string | null; // set when a festival or the Rush is being previewed from the link
  intro: boolean;
  tour: boolean;
}

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Links like ?event=spooky or ?rush=1 let anyone preview a festival or the Reading Rush. */
function readPreview(): string | null {
  try {
    const q = new URLSearchParams(location.search);
    const id = q.get("event");
    const parts: string[] = [];
    if (id && EVENTS.some((e) => e.id === id)) { live.override = id; parts.push(`${EVENTS.find((e) => e.id === id)!.name} festival`); }
    if (q.get("rush") === "1") { live.forceRush = true; parts.push("Reading Rush"); }
    return parts.length ? parts.join(" and ") : null;
  } catch { return null; }
}

class Game {
  private s: Save;
  private toasts: Toast[] = [];
  private reveal: Reveal | null = null;
  private welcome: Welcome | null = null;
  private intro = false;
  private tour = false;
  private preview: string | null;
  private listeners = new Set<() => void>();
  private snap: Snapshot;
  private nextToast = 1;
  private lastAchCheck = 0;
  private lastSave = 0;
  private lastAmbient = 0;
  private rushWasActive: boolean;

  constructor() {
    const now = Date.now();
    this.preview = readPreview();
    let s = E.parseSave(readStorage(KEY), now);
    const off = E.offlineEarnings(s, now);
    if (off.pages > 0) { s = off.save; this.welcome = { pages: off.pages, seconds: off.seconds }; }
    this.s = s;
    this.intro = readStorage(INTRO_KEY) !== "1";
    this.rushWasActive = rushStatus(now).active;
    this.snap = this.makeSnap(now);
    if (import.meta.env.DEV) (window as unknown as { __ambient?: typeof ambient }).__ambient = ambient;
  }

  /** Which mood the player hears: their own pick, or auto (festival, else the hour of the day). */
  private moodNow(now: number): { id: MoodId; name: string; playing: boolean } {
    const a = this.s.ambient;
    const id = (a.mood === "auto" ? autoMood(now, currentEvent(now)?.def.id ?? null) : a.mood) as MoodId;
    return { id, name: moodById(id).name, playing: a.on };
  }

  /** Keeps the sound in step with the settings, the clock and the Reading Rush. */
  private syncAmbient(now: number) {
    this.lastAmbient = now;
    const a = this.s.ambient;
    if (a.on) ambient.play(moodById(this.moodNow(now).id), a.volume, rushStatus(now).active);
    else ambient.stop();
  }

  private makeSnap(now: number): Snapshot {
    return {
      s: this.s, d: E.derive(this.s, now), now, toasts: this.toasts, reveal: this.reveal, welcome: this.welcome,
      ev: currentEvent(now), next: nextEvent(now), rush: rushStatus(now), week: { def: weeklyEvent(now), endsAt: weekEnd(now) }, mood: this.moodNow(now),
      preview: this.preview, intro: this.intro, tour: this.tour,
    };
  }
  private commit(s: Save, now = Date.now()) {
    this.s = s;
    this.snap = this.makeSnap(now);
    this.listeners.forEach((l) => l());
  }
  private refresh() { this.commit(this.s); }

  subscribe = (l: () => void) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };
  getSnapshot = () => this.snap;

  // ---------- messages ----------
  toast(text: string, kind: Toast["kind"] = "info") {
    const id = this.nextToast++;
    this.toasts = [...this.toasts.slice(-3), { id, text, kind }];
    this.refresh();
    window.setTimeout(() => { this.toasts = this.toasts.filter((t) => t.id !== id); this.refresh(); }, 4200);
  }
  private sfx(kind: Parameters<typeof play>[0]) { if (this.s.sound) play(kind); }

  /** Tells the player the moment a weekly milestone is reached. */
  private weeklyCheck(prev: Save, next: Save, now: number) {
    if (E.weeklyReached(next, now) > E.weeklyReached(prev, now)) {
      this.toast("Weekly milestone reached! Claim your reward in the Quests tab.", "good");
      this.sfx("achieve");
    }
    if (storyUnlocked(next) > storyUnlocked(prev)) {
      this.toast("A new chapter of the story is open. Find it in the Story tab.", "good");
      this.sfx("achieve");
    }
    if (E.questsDone(next, now) > E.questsDone(prev, now)) {
      this.toast(E.questsDone(next, now) === 3 ? "All three daily quests done! Collect your rewards in the Quests tab." : "Daily quest complete! Collect it in the Quests tab.", "good");
      this.sfx("achieve");
    }
  }

  /** Celebrates the moment a shelf is finished. */
  private shelfCheck(prev: Save, next: Save) {
    for (const sh of SHELVES) {
      if (shelfComplete(next, sh) && !shelfComplete(prev, sh)) {
        this.toast(`Shelf complete: ${sh.name}! +${Math.round(sh.bonus * 100)}% pages, permanently.`, "good");
        this.sfx("jackpot");
      }
    }
  }

  // ---------- loop ----------
  tick(dt: number, now = Date.now()) {
    const keyBefore = this.s.event.key;
    let s = E.tick(this.s, Math.min(dt, 5), now);
    this.weeklyCheck(this.s, s, now);

    // live moments: a festival begins, the Reading Rush starts
    if (s.event.key !== keyBefore) {
      const ev = currentEvent(now);
      if (ev) { this.toast(`${ev.def.name} is on! +${Math.round(ev.def.bonus * 100)}% pages, and limited books to find.`, "good"); this.sfx("jackpot"); }
    }
    const rush = rushStatus(now).active;
    if (rush && !this.rushWasActive) { this.toast("Reading Rush! 2x pages for 5 minutes.", "good"); this.sfx("jackpot"); }
    this.rushWasActive = rush;

    if (now - this.lastAchCheck > 1000) {
      this.lastAchCheck = now;
      const r = E.checkAchievements(s, now);
      s = r.save;
      if (r.unlocked.length) this.announce(r.unlocked);
    }
    this.commit(s, now);
    if (now - this.lastAmbient > 1000) this.syncAmbient(now);
    if (now - this.lastSave > 5000) this.save();
  }

  private announce(list: Ach[]) {
    // one toast however many unlock together, so a burst never covers the screen
    const gems = list.reduce((n, a) => n + a.gems, 0);
    this.toast(list.length === 1 ? `Achievement: ${list[0].name} (+${gems} gems)` : `${list.length} achievements unlocked (+${gems} gems)`, "good");
    for (const a of list) if (a.secretCode) this.toast(`Secret code unlocked: ${a.secretCode}. Find it in the Codes tab.`, "info");
    this.sfx("achieve");
  }

  /** Called when the tab becomes visible again after a long absence. */
  resume(now = Date.now()) {
    const off = E.offlineEarnings(this.s, now);
    if (off.pages > 0) { this.welcome = { pages: off.pages, seconds: off.seconds }; this.commit(off.save, now); }
  }

  save() {
    this.lastSave = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify({ ...this.s, lastSeen: Date.now() })); } catch { /* storage full or blocked */ }
  }

  // ---------- intro ----------
  openIntro() { this.intro = true; this.refresh(); }
  closeIntro() {
    this.intro = false;
    try { localStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ }
    // a brand new player gets a short walkthrough of the screen once
    if (readStorage(TOUR_KEY) !== "1" && this.s.lifePages < 300) this.tour = true;
    this.refresh();
  }
  openTour() { this.intro = false; this.tour = true; this.refresh(); }
  closeTour() {
    this.tour = false;
    try { localStorage.setItem(TOUR_KEY, "1"); } catch { /* ignore */ }
    this.refresh();
  }

  // ---------- actions ----------
  click(): number {
    const r = E.click(this.s, Date.now());
    this.weeklyCheck(this.s, r.save, Date.now());
    this.commit(r.save);
    this.sfx("click");
    return r.gained;
  }

  buyGen(i: number, qty: number | "max") {
    const n = E.buyGen(this.s, i, qty);
    if (!n) { this.sfx("error"); return false; }
    this.weeklyCheck(this.s, n, Date.now());
    this.commit(n);
    this.sfx("buy");
    return true;
  }

  buyUpgrade(id: string) {
    const n = E.buyUpgrade(this.s, id);
    if (!n) { this.sfx("error"); return false; }
    this.commit(n);
    this.sfx("buy");
    return true;
  }

  openCrate(id: "plain" | "gilded") {
    const r = E.openCrate(this.s, id);
    if (!r) { this.sfx("error"); this.toast(id === "plain" ? "Not enough pages for a crate." : "Not enough gems for a Gilded Reliquary.", "bad"); return; }
    this.reveal = { bookId: r.bookId, isNew: r.isNew, copies: r.copies, crate: id };
    this.weeklyCheck(this.s, r.save, Date.now());
    this.shelfCheck(this.s, r.save);
    this.commit(r.save);
    const rarity = BOOKS.find((b) => b.id === r.bookId)!.rarity;
    this.sfx(rarity === "legendary" || rarity === "epic" ? "jackpot" : "crate");
  }
  dismissReveal() { this.reveal = null; this.refresh(); }
  dismissWelcome() { this.welcome = null; this.refresh(); }

  buyBoost() {
    const n = E.buyBoost(this.s, Date.now());
    if (!n) { this.sfx("error"); this.toast("A boost costs 30 gems.", "bad"); return; }
    this.commit(n);
    this.sfx("code");
    this.toast("2x pages for 10 minutes!", "good");
  }

  redeem(input: string): E.RedeemResult {
    const r = E.redeem(this.s, input, Date.now());
    if (r.ok) {
      this.commit(r.save);
      const parts = r.parts.slice();
      if (r.pages > 0) parts.unshift(`${Math.floor(r.pages).toLocaleString()} pages`);
      this.toast(`Code redeemed: ${parts.join(", ")}`, "good");
      this.sfx("code");
    } else this.sfx("error");
    return r;
  }

  claimDaily() {
    const r = E.claimDaily(this.s, E.todayKey(), Date.now());
    if (!r) return;
    this.commit(r.save);
    this.toast(`Daily reward: ${r.gems} gems and ${Math.floor(r.pages).toLocaleString()} pages`, "good");
    this.sfx("code");
  }

  readChapter() {
    const r = readChapter(this.s);
    if (!r) return null;
    this.commit(r.save);
    this.toast(`Chapter ${r.chapter.id} read: +${r.chapter.gems} gems`, "good");
    this.sfx("code");
    return r.chapter.id;
  }

  claimQuest(i: number) {
    const r = E.claimQuest(this.s, i, Date.now());
    if (!r) { this.sfx("error"); return; }
    this.commit(r.save);
    this.toast(`Quest reward: ${r.parts.join(", ")}`, "good");
    this.sfx("code");
  }
  claimQuestBonus() {
    const r = E.claimQuestBonus(this.s, Date.now());
    if (!r) { this.sfx("error"); return; }
    this.commit(r.save);
    this.toast(`Daily bonus: ${r.parts.join(", ")}`, "good");
    this.sfx("jackpot");
  }

  claimWeekly(tier: number) {
    const now = Date.now();
    const r = E.claimWeekly(this.s, tier, now);
    if (!r) { this.sfx("error"); return; }
    if (r.crate) this.shelfCheck(this.s, r.save);
    if (r.crate) this.reveal = { bookId: r.crate.bookId, isNew: r.crate.isNew, copies: r.crate.copies, crate: "gilded" };
    this.commit(r.save, now);
    this.toast(`Weekly reward claimed: ${WEEKLY_REWARDS[tier].text}`, "good");
    this.sfx(r.crate ? "jackpot" : "code");
  }

  // ---------- festival ----------
  buyEventBook(id: string) {
    const n = E.buyEventBook(this.s, id, Date.now());
    if (!n) { this.sfx("error"); this.toast("Not enough festival tokens for that book.", "bad"); return; }
    this.commit(n);
    this.sfx("jackpot");
    this.toast("Limited festival book added to your collection!", "good");
  }
  buyEventBoost() {
    const n = E.buyEventBoost(this.s, Date.now());
    if (!n) { this.sfx("error"); this.toast("Not enough festival tokens for a boost.", "bad"); return; }
    this.commit(n);
    this.sfx("code");
    this.toast("2x pages for 10 minutes!", "good");
  }
  claimEventGift() {
    const n = E.claimEventGift(this.s, E.todayKey(), Date.now());
    if (!n) return;
    this.commit(n);
    this.sfx("code");
    this.toast("Festival gift claimed!", "good");
  }

  rebirth() {
    const n = E.rebirth(this.s);
    if (!n) return false;
    this.commit(n);
    this.toast(`New Edition published! Edition ${n.editions}.`, "good");
    this.sfx("jackpot");
    return true;
  }

  // ---------- ambient sound ----------
  setAmbient(on: boolean) {
    this.commit({ ...this.s, ambient: { ...this.s.ambient, on } });
    this.syncAmbient(Date.now());
  }
  toggleAmbient() { this.setAmbient(!this.s.ambient.on); }
  setAmbientVolume(volume: number) {
    this.commit({ ...this.s, ambient: { ...this.s.ambient, volume: Math.min(1, Math.max(0, volume)) } });
    this.syncAmbient(Date.now());
  }
  setAmbientMood(mood: "auto" | MoodId) {
    this.commit({ ...this.s, ambient: { ...this.s.ambient, mood } });
    this.syncAmbient(Date.now());
  }
  /** Silence while the tab is hidden, so a background tab never plays sound. */
  audioVisible(visible: boolean) { if (visible) ambient.resume(); else ambient.pause(); }

  toggleSound() { this.commit({ ...this.s, sound: !this.s.sound }); }

  exportSave(): string { return btoa(JSON.stringify(this.s)); }
  importSave(text: string): boolean {
    try {
      const raw = atob(text.trim());
      JSON.parse(raw);
      this.commit(E.parseSave(raw, Date.now()));
      this.save();
      return true;
    } catch { return false; }
  }

  reset() {
    this.reveal = null; this.welcome = null;
    this.commit(E.newSave(Date.now()));
    this.save();
  }
}

export const game = new Game();
