export type Rarity = "common" | "rare" | "epic" | "legendary" | "event";

export interface Save {
  v: 1;
  pages: number; // spendable
  runPages: number; // earned in the current edition
  lifePages: number; // earned ever
  gems: number;
  editions: number;
  clicks: number;
  gens: number[]; // owned count per generator
  upgrades: string[];
  books: Record<string, number>; // copies owned per book id
  opened: number; // crates opened
  codes: string[]; // redeemed codes (upper case)
  ach: string[]; // unlocked achievement ids
  boostUntil: number; // epoch ms: 2x pages until then
  daily: { last: string; streak: number };
  story: { read: number }; // chapters of the story the player has read
  /** Today's quest progress; starts over when the date changes. */
  quest: { day: string; clicks: number; staff: number; crates: number; minutes: number; claimed: boolean[]; bonus: boolean };
  lastSeen: number; // epoch ms
  event: { key: string; tokens: number; gift: string; clickAcc: number; timeAcc: number }; // current festival progress
  weekly: { key: string; progress: number; claimed: boolean[] }; // this week's library event
  ambient: { on: boolean; volume: number; mood: string }; // ambient sound settings
  sound: boolean;
  created: number;
}

export interface Derived {
  cps: number; // pages per second
  click: number; // pages per click
  bookBonus: number; // 0.25 = +25%
  editionMult: number;
  boostMult: number;
  globalMult: number;
  allMult: number; // everything that multiplies helper output
  eventMult: number; // festival bonus, 1 when no festival
  rushMult: number; // 2 during the hourly Reading Rush
}

export interface Reward {
  pagesMinutes?: number; // minutes of current production
  minPages?: number; // floor for the pages reward
  gems?: number;
  boostMinutes?: number;
}
