import type { Book } from "./data";
import type { Reward } from "./types";

// Festivals follow the player's own calendar, so the game feels alive without a server.
// Each one repeats every year. Its books can only be bought while it is on.

export interface EventBook extends Book { cost: number }

export interface GameEvent {
  id: string;
  name: string;
  tagline: string;
  token: string; // what the festival currency is called
  icon: "snowflake" | "heart" | "flower" | "sun" | "pencil" | "pumpkin" | "mug";
  start: [number, number]; // [month 1-12, day], inclusive
  end: [number, number]; // inclusive, may wrap past new year
  bonus: number; // 0.25 = +25% pages while it runs
  color: string;
  ink: string;
  code: string;
  codeDesc: string;
  codeReward: Reward;
  books: EventBook[];
}

const book = (event: string, n: number, title: string, blurb: string, hue: number, cost: number): EventBook => ({
  id: `ev-${event}-${n}`, title, blurb, hue, cost, rarity: "event",
});

export const EVENTS: GameEvent[] = [
  {
    id: "winter", name: "Winter Reading Festival", tagline: "Cozy up. It's snowing words.", token: "Snowflakes", icon: "snowflake",
    start: [12, 1], end: [1, 6], bonus: 0.25, color: "#8ed1ff", ink: "#14365c",
    code: "WINTERREADS", codeDesc: "40 gems and 20 minutes of 2x pages", codeReward: { gems: 40, boostMinutes: 20 },
    books: [
      book("winter", 1, "The Snowglobe Atlas", "Every globe holds a tiny town.", 200, 60),
      book("winter", 2, "Frostbitten Fables", "Stories best told by the fire.", 212, 90),
      book("winter", 3, "Hot Cocoa Chronicles", "Marshmallows are a plot device.", 20, 130),
      book("winter", 4, "The Midnight Sleigh Mystery", "Who left the reindeer unattended?", 350, 200),
    ],
  },
  {
    id: "love", name: "Love Stories Week", tagline: "Every great book has a great pair of bookmarks.", token: "Hearts", icon: "heart",
    start: [2, 8], end: [2, 16], bonus: 0.25, color: "#ff9db8", ink: "#5c1230",
    code: "LOVEBOOKS", codeDesc: "30 gems and 30 minutes of pages", codeReward: { gems: 30, pagesMinutes: 30, minPages: 5000 },
    books: [
      book("love", 1, "Letters Never Sent", "A drawer full of almosts.", 340, 60),
      book("love", 2, "The Poet's Valentine", "Roses are red. Rhymes are hard.", 355, 90),
      book("love", 3, "Two Bookmarks", "They kept losing the same page.", 320, 130),
      book("love", 4, "A Very Long Courtship", "Three hundred chapters of waiting.", 10, 200),
    ],
  },
  {
    id: "spring", name: "Spring Book Fair", tagline: "Fresh stories, freshly bloomed.", token: "Blossoms", icon: "flower",
    start: [3, 20], end: [4, 20], bonus: 0.25, color: "#9be89b", ink: "#1d4d1d",
    code: "SPRINGFAIR", codeDesc: "30 gems and 30 minutes of 2x pages", codeReward: { gems: 30, boostMinutes: 30 },
    books: [
      book("spring", 1, "The Garden That Read Back", "It has opinions about tulips.", 130, 60),
      book("spring", 2, "Seeds of a Story", "Plant a plot. Water daily.", 95, 90),
      book("spring", 3, "Rainy Day Poems", "Puddles make excellent rhymes.", 175, 130),
      book("spring", 4, "The Great Bake Sale Caper", "Someone ate the evidence.", 40, 200),
    ],
  },
  {
    id: "summer", name: "Summer Reading Challenge", tagline: "Sunshine, shade and one more chapter.", token: "Sunshines", icon: "sun",
    start: [6, 15], end: [8, 31], bonus: 0.3, color: "#ffd75e", ink: "#5b3b00",
    code: "SUMMERREADS", codeDesc: "40 gems and 45 minutes of pages", codeReward: { gems: 40, pagesMinutes: 45, minPages: 8000 },
    books: [
      book("summer", 1, "Beach Read", "Sand in the spine. Worth it.", 45, 60),
      book("summer", 2, "The Lemonade Detective", "Solves crimes, one sip at a time.", 55, 90),
      book("summer", 3, "Fireflies and Fables", "Stories told after dark.", 70, 130),
      book("summer", 4, "Road Trip Atlas", "Are we there yet? Nearly.", 15, 200),
    ],
  },
  {
    id: "school", name: "Back to School", tagline: "New notebooks, new adventures.", token: "Pencils", icon: "pencil",
    start: [9, 1], end: [9, 21], bonus: 0.25, color: "#c3b1ec", ink: "#2c1b57",
    code: "BACK2SCHOOL", codeDesc: "30 gems and 30 minutes of 2x pages", codeReward: { gems: 30, boostMinutes: 30 },
    books: [
      book("school", 1, "The Teacher's Secret Shelf", "Where the best books hide.", 270, 60),
      book("school", 2, "Homework Monsters", "They only eat unfinished work.", 140, 90),
      book("school", 3, "Lunchbox Legends", "Epic tales of sandwich diplomacy.", 30, 130),
      book("school", 4, "The Last Day of Summer", "Make it count.", 205, 200),
    ],
  },
  {
    id: "spooky", name: "Spooky Season", tagline: "Lights off. Flashlights on. Keep reading.", token: "Pumpkins", icon: "pumpkin",
    start: [10, 15], end: [11, 5], bonus: 0.3, color: "#ffab40", ink: "#4a2400",
    code: "SPOOKYREADS", codeDesc: "50 gems and 30 minutes of 2x pages", codeReward: { gems: 50, boostMinutes: 30 },
    books: [
      book("spooky", 1, "Haunted Hardcovers", "They whisper when shelved wrong.", 280, 60),
      book("spooky", 2, "The Lantern Keeper", "Someone has to mind the lights.", 35, 90),
      book("spooky", 3, "A Skeleton's Guide to Manners", "Bone-appetit.", 160, 130),
      book("spooky", 4, "The Midnight Library Ghost", "Overdue since 1887.", 250, 200),
    ],
  },
  {
    id: "cozy", name: "Cozy Reading Month", tagline: "Blankets, mugs and long evenings.", token: "Mugs", icon: "mug",
    start: [11, 6], end: [11, 30], bonus: 0.2, color: "#e0b787", ink: "#47290c",
    code: "COZYCORNER", codeDesc: "25 gems and 30 minutes of pages", codeReward: { gems: 25, pagesMinutes: 30, minPages: 4000 },
    books: [
      book("cozy", 1, "The Rainy Window Collection", "Best read with the sound on.", 205, 60),
      book("cozy", 2, "Soup and Sonnets", "Warm words for cold days.", 25, 90),
      book("cozy", 3, "Blanket Fort Tales", "Fort rules are in chapter one.", 310, 130),
      book("cozy", 4, "The Reading Cat", "It has finished more books than you.", 30, 200),
    ],
  },
];

export const EVENT_BOOKS: EventBook[] = EVENTS.flatMap((e) => e.books);
export const eventOfBook = (id: string) => EVENTS.find((e) => e.books.some((b) => b.id === id));

// ---------- festival economy ----------
export const TOKEN_PER_CLICKS = 25; // one token for every 25 clicks
export const TOKEN_EVERY_SECONDS = 90; // plus one every 90 seconds of play
export const EVENT_GIFT_TOKENS = 15; // daily gift
export const EVENT_BOOST_TOKENS = 40;
export const EVENT_SET_BONUS = 0.2; // owning a festival's whole set

// ---------- schedule ----------
/** Tests and preview links can switch the live schedule off, or force a festival. */
export const live = { enabled: true, override: null as string | null, forceRush: false };

export interface ActiveEvent { def: GameEvent; key: string; startsAt: number; endsAt: number }

function windowFor(e: GameEvent, year: number) {
  const [sm, sd] = e.start, [em, ed] = e.end;
  const wraps = em < sm || (em === sm && ed < sd);
  return { start: new Date(year, sm - 1, sd).getTime(), end: new Date(wraps ? year + 1 : year, em - 1, ed + 1).getTime() };
}

export function currentEvent(now: number): ActiveEvent | null {
  if (!live.enabled) return null;
  if (live.override) {
    const def = EVENTS.find((e) => e.id === live.override);
    if (def) return { def, key: `${def.id}-preview`, startsAt: now - 864e5, endsAt: now + 5 * 864e5 };
  }
  const y = new Date(now).getFullYear();
  for (const def of EVENTS) {
    for (const yr of [y - 1, y]) {
      const w = windowFor(def, yr);
      if (now >= w.start && now < w.end) return { def, key: `${def.id}-${yr}`, startsAt: w.start, endsAt: w.end };
    }
  }
  return null;
}

export function nextEvent(now: number): { def: GameEvent; startsAt: number } | null {
  const y = new Date(now).getFullYear();
  let best: { def: GameEvent; startsAt: number } | null = null;
  for (const def of EVENTS) {
    for (const yr of [y, y + 1]) {
      const s = windowFor(def, yr).start;
      if (s > now && (!best || s < best.startsAt)) best = { def, startsAt: s };
    }
  }
  return best;
}

/** The Reading Rush: the first 5 minutes of every hour. */
export function rushStatus(now: number): { active: boolean; seconds: number } {
  if (live.forceRush) return { active: true, seconds: 240 };
  if (!live.enabled) return { active: false, seconds: 0 };
  const d = new Date(now);
  const t = d.getMinutes() * 60 + d.getSeconds();
  return t < 300 ? { active: true, seconds: 300 - t } : { active: false, seconds: 3600 - t };
}

/** A past festival's code, so it can say "expired" instead of "doesn't exist". */
export const eventByCode = (code: string) => EVENTS.find((e) => e.code === code);
