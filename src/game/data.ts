import type { Derived, Rarity, Reward, Save } from "./types";

// ---------- rarities ----------
export const RARITIES: Record<Rarity, { label: string; color: string; bonus: number }> = {
  common: { label: "Common", color: "#8d99ae", bonus: 0.01 },
  rare: { label: "Rare", color: "#3a86ff", bonus: 0.03 },
  epic: { label: "Epic", color: "#9b5de5", bonus: 0.08 },
  legendary: { label: "Legendary", color: "#f9a620", bonus: 0.25 },
};
export const RARITY_ORDER: Rarity[] = ["common", "rare", "epic", "legendary"];

// ---------- helpers that earn pages on their own ----------
export interface Gen { id: string; name: string; blurb: string; baseCost: number; cps: number }

export const GEN_GROWTH = 1.15;
export const MILESTONES = [10, 25, 50, 100, 200]; // each one doubles that helper

export const GENS: Gen[] = [
  { id: "worm", name: "Bookworm", blurb: "Munches through a page or two.", baseCost: 15, cps: 0.1 },
  { id: "turner", name: "Page Turner", blurb: "Never loses their place.", baseCost: 100, cps: 1 },
  { id: "nook", name: "Reading Nook", blurb: "A comfy chair works wonders.", baseCost: 1100, cps: 8 },
  { id: "club", name: "Book Club", blurb: "Mostly here for the snacks.", baseCost: 12000, cps: 47 },
  { id: "librarian", name: "Librarian", blurb: "Shh. Pages are being made.", baseCost: 130000, cps: 260 },
  { id: "press", name: "Printing Press", blurb: "Clack, clack, clack.", baseCost: 1.4e6, cps: 1400 },
  { id: "archive", name: "Wizard's Archive", blurb: "The shelves rearrange themselves.", baseCost: 2e7, cps: 7800 },
  { id: "infinite", name: "Infinite Library", blurb: "Every book that ever could be.", baseCost: 3.3e8, cps: 44000 },
];

export const genCost = (i: number, owned: number, qty = 1) => {
  const g = GENS[i];
  // geometric series: cost of buying `qty` starting from `owned`
  return Math.ceil((g.baseCost * Math.pow(GEN_GROWTH, owned) * (Math.pow(GEN_GROWTH, qty) - 1)) / (GEN_GROWTH - 1));
};

// ---------- one-time upgrades ----------
export interface Upgrade { id: string; name: string; blurb: string; cost: number; kind: "click" | "global" | "clickcps"; value: number }

export const UPGRADES: Upgrade[] = [
  { id: "eyes", name: "Sharp Eyes", blurb: "Clicks are worth 2x.", cost: 100, kind: "click", value: 2 },
  { id: "speed", name: "Speed Reading", blurb: "Clicks are worth 2x.", cost: 1500, kind: "click", value: 2 },
  { id: "chairs", name: "Cozy Chairs", blurb: "All pages +25%.", cost: 5000, kind: "global", value: 1.25 },
  { id: "memory", name: "Photographic Memory", blurb: "Clicks are worth 2x.", cost: 25000, kind: "click", value: 2 },
  { id: "tea", name: "Tea and Biscuits", blurb: "All pages +50%.", cost: 150000, kind: "global", value: 1.5 },
  { id: "day", name: "Thousand-Page Day", blurb: "Clicks are worth 2x.", cost: 500000, kind: "click", value: 2 },
  { id: "windows", name: "Bigger Windows", blurb: "All pages +50%.", cost: 4e6, kind: "global", value: 1.5 },
  { id: "frenzy", name: "Reading Frenzy", blurb: "Each click also earns 5% of your pages per second.", cost: 1e7, kind: "clickcps", value: 0.05 },
  { id: "gold", name: "Golden Bookmarks", blurb: "All pages x2.", cost: 1e8, kind: "global", value: 2 },
];

// ---------- books to collect ----------
export interface Book { id: string; title: string; rarity: Rarity; blurb: string; hue: number }

export const BOOKS: Book[] = [
  // common
  { id: "sleepy-dragon", title: "The Sleepy Dragon", rarity: "common", blurb: "A bedtime story. The dragon wins.", hue: 12 },
  { id: "cooking-fire", title: "Cooking With Fire", rarity: "common", blurb: "Recipes best made outdoors.", hue: 28 },
  { id: "first-spellbook", title: "My First Spellbook", rarity: "common", blurb: "Page one: do not read page two.", hue: 265 },
  { id: "tiny-knights", title: "Tales of Tiny Knights", rarity: "common", blurb: "Small heroes, big adventures.", hue: 205 },
  { id: "unread-map", title: "The Map Nobody Read", rarity: "common", blurb: "X marks the spot. Probably.", hue: 45 },
  { id: "ghost-wimps", title: "Ghost Stories for Wimps", rarity: "common", blurb: "Boo. Sorry. Boo!", hue: 180 },
  { id: "befriend-troll", title: "How to Befriend a Troll", rarity: "common", blurb: "Bring snacks. Not goats.", hue: 120 },
  { id: "pocket-spells", title: "Pocket Dictionary of Spells", rarity: "common", blurb: "From abracadabra to zap.", hue: 310 },
  // rare
  { id: "moon-cartographer", title: "The Moon Cartographer", rarity: "rare", blurb: "Maps of places that only exist at night.", hue: 225 },
  { id: "clockwork-fox", title: "Clockwork Fox", rarity: "rare", blurb: "A fox made of gears and mischief.", hue: 24 },
  { id: "tea-with-kraken", title: "Tea With a Kraken", rarity: "rare", blurb: "Eight cups. Eight arms.", hue: 190 },
  { id: "glass-forest", title: "The Glass Forest", rarity: "rare", blurb: "Walk softly.", hue: 160 },
  { id: "dragon-postal", title: "Dragon Postal Service", rarity: "rare", blurb: "Fast, hot and always on time.", hue: 5 },
  { id: "lamp-lighter", title: "The Lamplighter's Secret", rarity: "rare", blurb: "Why the streetlights hum.", hue: 48 },
  { id: "paper-sailors", title: "Paper Sailors", rarity: "rare", blurb: "A fleet folded from old maps.", hue: 210 },
  { id: "bakers-alchemy", title: "The Baker's Alchemy", rarity: "rare", blurb: "Gold is nice. Bread is better.", hue: 35 },
  // epic
  { id: "storm-singer", title: "Song of the Storm Singer", rarity: "epic", blurb: "Thunder keeps the beat.", hue: 250 },
  { id: "phoenix-ledger", title: "The Phoenix Ledger", rarity: "epic", blurb: "Every ending is an accounting error.", hue: 14 },
  { id: "star-whisperer", title: "Star Whisperer", rarity: "epic", blurb: "They talk more than you'd think.", hue: 280 },
  { id: "sunken-library", title: "The Sunken Library", rarity: "epic", blurb: "Waterproof. Mostly.", hue: 195 },
  { id: "king-of-nothing", title: "The King of Nothing", rarity: "epic", blurb: "He rules it very well.", hue: 330 },
  // legendary
  { id: "book-of-books", title: "The Book of Books", rarity: "legendary", blurb: "It contains every other book. And itself.", hue: 42 },
  { id: "last-chapter", title: "The Last Chapter", rarity: "legendary", blurb: "Nobody has finished it. Nobody wants to.", hue: 350 },
  { id: "first-word", title: "The First Word", rarity: "legendary", blurb: "Before the story, there was a word.", hue: 55 },
];

export const bookById = (id: string) => BOOKS.find((b) => b.id === id)!;

// ---------- crates ----------
export interface Crate { id: "plain" | "gilded"; name: string; blurb: string; weights: Record<Rarity, number> }
export const CRATES: Crate[] = [
  { id: "plain", name: "Plain Crate", blurb: "Costs pages. Anything could be inside.", weights: { common: 70, rare: 24, epic: 5, legendary: 1 } },
  { id: "gilded", name: "Gilded Crate", blurb: "Costs gems. Always Rare or better.", weights: { common: 0, rare: 70, epic: 26, legendary: 4 } },
];
export const GILDED_GEM_COST = 40;
export const BOOST_GEM_COST = 30;
export const plainCrateCost = (opened: number) => Math.floor(1000 * Math.pow(1.06, opened));

// ---------- codes ----------
export interface CodeDef { code: string; desc: string; status: "active" | "expired" | "secret"; reward: Reward }

export const CODES: CodeDef[] = [
  { code: "WELCOME", desc: "A little head start", status: "active", reward: { pagesMinutes: 10, minPages: 500 } },
  { code: "BOOKWORM", desc: "10 gems", status: "active", reward: { gems: 10 } },
  { code: "READMORE", desc: "2x pages for 15 minutes", status: "active", reward: { boostMinutes: 15 } },
  { code: "CHAPTER1", desc: "30 minutes of pages", status: "active", reward: { pagesMinutes: 30, minPages: 2000 } },
  { code: "LIBRARY", desc: "25 gems", status: "active", reward: { gems: 25 } },
  { code: "SPOOKY", desc: "Halloween event (over)", status: "expired", reward: { gems: 50 } },
  { code: "SUMMER", desc: "Summer reading (over)", status: "expired", reward: { boostMinutes: 60 } },
  { code: "ONCEUPONATIME", desc: "Secret: 50 gems", status: "secret", reward: { gems: 50 } },
  { code: "HAPPYENDING", desc: "Secret: 2 hours of pages", status: "secret", reward: { pagesMinutes: 120, minPages: 10000 } },
];

// ---------- achievements ----------
export interface Ach { id: string; name: string; desc: string; gems: number; secretCode?: string; test: (s: Save, d: Derived) => boolean }

const totalGens = (s: Save) => s.gens.reduce((a, b) => a + b, 0);
const booksOwned = (s: Save) => Object.keys(s.books).length;

export const ACHIEVEMENTS: Ach[] = [
  { id: "a1", name: "Page One", desc: "Read your first page.", gems: 1, test: (s) => s.clicks >= 1 },
  { id: "a2", name: "Finger Workout", desc: "Click 500 times.", gems: 3, test: (s) => s.clicks >= 500 },
  { id: "a3", name: "Blister Warning", desc: "Click 5,000 times.", gems: 8, test: (s) => s.clicks >= 5000 },
  { id: "a4", name: "A Thousand Pages", desc: "Earn 1,000 pages.", gems: 2, test: (s) => s.lifePages >= 1e3 },
  { id: "a5", name: "A Million Pages", desc: "Earn 1,000,000 pages.", gems: 10, secretCode: "ONCEUPONATIME", test: (s) => s.lifePages >= 1e6 },
  { id: "a6", name: "A Billion Pages", desc: "Earn 1,000,000,000 pages.", gems: 30, test: (s) => s.lifePages >= 1e9 },
  { id: "a7", name: "Hired Help", desc: "Own 10 helpers.", gems: 3, test: (s) => totalGens(s) >= 10 },
  { id: "a8", name: "Small Staff", desc: "Own 50 helpers.", gems: 8, test: (s) => totalGens(s) >= 50 },
  { id: "a9", name: "Whole Town", desc: "Own 200 helpers.", gems: 20, test: (s) => totalGens(s) >= 200 },
  { id: "a10", name: "Bookshelf Started", desc: "Collect 3 different books.", gems: 3, test: (s) => booksOwned(s) >= 3 },
  { id: "a11", name: "Bookshelf Full", desc: "Collect 12 different books.", gems: 12, test: (s) => booksOwned(s) >= 12 },
  { id: "a12", name: "The Whole Library", desc: "Collect every book.", gems: 60, secretCode: "HAPPYENDING", test: (s) => booksOwned(s) >= BOOKS.length },
  { id: "a13", name: "Lucky Find", desc: "Find a Legendary book.", gems: 15, test: (s) => BOOKS.some((b) => b.rarity === "legendary" && s.books[b.id]) },
  { id: "a14", name: "Second Edition", desc: "Publish a New Edition.", gems: 10, test: (s) => s.editions >= 1 },
  { id: "a15", name: "Code Breaker", desc: "Redeem 3 codes.", gems: 5, test: (s) => s.codes.length >= 3 },
  { id: "a16", name: "Speed Reader", desc: "Reach 100 pages per second.", gems: 6, test: (_s, d) => d.cps >= 100 },
];

// ---------- daily reward ----------
export const DAILY: { gems: number; pagesMinutes: number }[] = [
  { gems: 2, pagesMinutes: 5 },
  { gems: 3, pagesMinutes: 8 },
  { gems: 4, pagesMinutes: 12 },
  { gems: 5, pagesMinutes: 15 },
  { gems: 8, pagesMinutes: 20 },
  { gems: 10, pagesMinutes: 30 },
  { gems: 25, pagesMinutes: 60 },
];

// ---------- editions (rebirth) ----------
export const EDITION_MIN_PAGES = 1e6;
export const EDITION_BONUS = 0.1; // per edition
export const editionGain = (runPages: number) => (runPages < EDITION_MIN_PAGES ? 0 : Math.floor(Math.sqrt(runPages / EDITION_MIN_PAGES)));
