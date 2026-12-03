import { EVENT_BOOKS } from "./events";
import type { Derived, Rarity, Reward, Save } from "./types";

// ---------- rarities ----------
export type CrateRarity = Exclude<Rarity, "event">;

export const RARITIES: Record<Rarity, { label: string; color: string; bonus: number }> = {
  common: { label: "Common", color: "#8f9bb3", bonus: 0.01 },
  rare: { label: "Rare", color: "#4f8cff", bonus: 0.03 },
  epic: { label: "Epic", color: "#a66bff", bonus: 0.08 },
  legendary: { label: "Legendary", color: "#f2b134", bonus: 0.25 },
  event: { label: "Festival", color: "#ff6b9a", bonus: 0.04 },
};
export const RARITY_ORDER: CrateRarity[] = ["common", "rare", "epic", "legendary"];

// ---------- staff who earn pages on their own ----------
export interface Gen { id: string; name: string; blurb: string; baseCost: number; cps: number }

export const GEN_GROWTH = 1.15;
export const MILESTONES = [10, 25, 50, 100, 200]; // each one doubles that role

export const GENS: Gen[] = [
  { id: "scribe", name: "Apprentice Scribe", blurb: "Copies out pages by candlelight.", baseCost: 15, cps: 0.1 },
  { id: "reader", name: "Night Reader", blurb: "Only comes alive after midnight.", baseCost: 100, cps: 1 },
  { id: "alcove", name: "Quiet Alcove", blurb: "A corner where stories drift in.", baseCost: 1100, cps: 8 },
  { id: "society", name: "Secret Society", blurb: "They meet in the stacks. Do not ask.", baseCost: 12000, cps: 47 },
  { id: "archivist", name: "Head Archivist", blurb: "Knows where everything is buried.", baseCost: 130000, cps: 260 },
  { id: "engine", name: "Ink Engine", blurb: "Clanks, hisses, prints a novel an hour.", baseCost: 1.4e6, cps: 1400 },
  { id: "stacks", name: "Forbidden Stacks", blurb: "The shelves rearrange when you look away.", baseCost: 2e7, cps: 7800 },
  { id: "infinite", name: "The Infinite Archive", blurb: "Every book that ever could be written.", baseCost: 3.3e8, cps: 44000 },
];

export const genCost = (i: number, owned: number, qty = 1) => {
  const g = GENS[i];
  // geometric series: cost of buying `qty` starting from `owned`
  return Math.ceil((g.baseCost * Math.pow(GEN_GROWTH, owned) * (Math.pow(GEN_GROWTH, qty) - 1)) / (GEN_GROWTH - 1));
};

// ---------- one-time upgrades ----------
export interface Upgrade { id: string; name: string; blurb: string; cost: number; kind: "click" | "global" | "clickcps"; value: number }

export const UPGRADES: Upgrade[] = [
  { id: "eyes", name: "Candlelight", blurb: "Each read is worth 2x.", cost: 100, kind: "click", value: 2 },
  { id: "speed", name: "Speed Reading", blurb: "Each read is worth 2x.", cost: 1500, kind: "click", value: 2 },
  { id: "chairs", name: "Velvet Armchairs", blurb: "All pages +25%.", cost: 5000, kind: "global", value: 1.25 },
  { id: "memory", name: "Perfect Recall", blurb: "Each read is worth 2x.", cost: 25000, kind: "click", value: 2 },
  { id: "tea", name: "Midnight Coffee", blurb: "All pages +50%.", cost: 150000, kind: "global", value: 1.5 },
  { id: "day", name: "The All-Nighter", blurb: "Each read is worth 2x.", cost: 500000, kind: "click", value: 2 },
  { id: "windows", name: "Stained Glass Windows", blurb: "All pages +50%.", cost: 4e6, kind: "global", value: 1.5 },
  { id: "frenzy", name: "Fever Dream", blurb: "Each read also earns 5% of your pages per second.", cost: 1e7, kind: "clickcps", value: 0.05 },
  { id: "gold", name: "Gilded Spines", blurb: "All pages x2.", cost: 1e8, kind: "global", value: 2 },
];

// ---------- books to collect ----------
export interface Book { id: string; title: string; rarity: Rarity; blurb: string; hue: number }

export const BOOKS: Book[] = [
  // common
  { id: "ash-and-ember", title: "Ash & Ember", rarity: "common", blurb: "A love story that starts with a fire.", hue: 12 },
  { id: "last-lighthouse", title: "The Last Lighthouse", rarity: "common", blurb: "Somebody still keeps the lamp lit.", hue: 205 },
  { id: "letters-hollow", title: "Letters From the Hollow", rarity: "common", blurb: "Nobody remembers who sent them.", hue: 28 },
  { id: "study-shadows", title: "A Study in Shadows", rarity: "common", blurb: "The detective is the suspect.", hue: 265 },
  { id: "salt-road", title: "Salt Road", rarity: "common", blurb: "Three travellers, one lie.", hue: 45 },
  { id: "forgot-winter", title: "The Girl Who Forgot Winter", rarity: "common", blurb: "Spring arrived early. Why?", hue: 180 },
  { id: "paper-hearts", title: "Paper Hearts, Iron Bones", rarity: "common", blurb: "Fragile things survive longest.", hue: 330 },
  { id: "midnight-observatory", title: "Midnight at the Observatory", rarity: "common", blurb: "The stars are keeping score.", hue: 235 },
  { id: "dead-letter-office", title: "The Dead Letter Office", rarity: "common", blurb: "Every unsent letter ends up here. Someone reads them.", hue: 20 },
  { id: "homeroom-ghost", title: "The Homeroom Ghost", rarity: "common", blurb: "Present every day. Technically not enrolled.", hue: 150 },
  { id: "last-bus", title: "Last Bus to Nowhere", rarity: "common", blurb: "It only stops for people who have stopped looking.", hue: 215 },
  { id: "mixtape-summer", title: "Mixtape Summer", rarity: "common", blurb: "Twelve songs, one terrible decision.", hue: 320 },
  { id: "spare-room", title: "The Spare Room Society", rarity: "common", blurb: "Four strangers, one sofa, zero rules.", hue: 40 },
  { id: "snow-day-cafe", title: "The Snow Day Café", rarity: "common", blurb: "Nobody can leave. Nobody wants to.", hue: 195 },
  { id: "return-to-sender", title: "Return to Sender", rarity: "common", blurb: "She wrote back. Eleven years late.", hue: 15 },
  // rare
  { id: "moon-cartographer", title: "The Moon Cartographer", rarity: "rare", blurb: "Maps of places that only exist at night.", hue: 225 },
  { id: "clockwork-fox", title: "Clockwork Fox", rarity: "rare", blurb: "Built to forget. Learned to remember.", hue: 24 },
  { id: "treaty-tide", title: "A Treaty With the Tide", rarity: "rare", blurb: "The sea always collects.", hue: 190 },
  { id: "glass-forest", title: "The Glass Forest", rarity: "rare", blurb: "Walk softly. Everything listens.", hue: 160 },
  { id: "wings-wax", title: "Wings & Wax", rarity: "rare", blurb: "Fly high. Mind the sun.", hue: 5 },
  { id: "lamplighters-secret", title: "The Lamplighter's Secret", rarity: "rare", blurb: "Why the streetlights hum at night.", hue: 48 },
  { id: "paper-sailors", title: "Paper Sailors", rarity: "rare", blurb: "A fleet folded from old maps.", hue: 210 },
  { id: "alchemists-apprentice", title: "The Alchemist's Apprentice", rarity: "rare", blurb: "Gold is easy. Honesty is not.", hue: 35 },
  { id: "enemy-stacks", title: "Enemies in the Stacks", rarity: "rare", blurb: "One library card. Two people who refuse to share.", hue: 350 },
  { id: "thornfield", title: "Thornfield Academy", rarity: "rare", blurb: "The scholarship comes with a curfew and a curse.", hue: 140 },
  { id: "ink-heist", title: "The Ink Heist", rarity: "rare", blurb: "Five thieves, one vault, a very particular pen.", hue: 255 },
  { id: "midnight-bakery", title: "The Midnight Bakery", rarity: "rare", blurb: "The bread knows what you did.", hue: 30 },
  { id: "rooftop-choir", title: "The Rooftop Choir", rarity: "rare", blurb: "Seven voices, one fire escape, no audition.", hue: 300 },
  { id: "comeback-tour", title: "The Comeback Tour", rarity: "rare", blurb: "The band broke up. The fans did not.", hue: 345 },
  { id: "spring-again", title: "Spring, Again", rarity: "rare", blurb: "A town that gets to start the year over.", hue: 120 },
  // epic
  { id: "storm-singer", title: "Song of the Storm Singer", rarity: "epic", blurb: "Thunder keeps the beat.", hue: 250 },
  { id: "phoenix-ledger", title: "The Phoenix Ledger", rarity: "epic", blurb: "Every ending is an accounting error.", hue: 14 },
  { id: "star-whisperer", title: "Star Whisperer", rarity: "epic", blurb: "They talk more than you would think.", hue: 280 },
  { id: "sunken-library", title: "The Sunken Library", rarity: "epic", blurb: "Waterproof. Mostly.", hue: 195 },
  { id: "king-of-nothing", title: "The King of Nothing", rarity: "epic", blurb: "He rules it very well.", hue: 330 },
  { id: "crown-of-ravens", title: "Crown of Ravens", rarity: "epic", blurb: "The birds picked the heir. Nobody asked the heir.", hue: 270 },
  { id: "understudy-queen", title: "The Understudy Queen", rarity: "epic", blurb: "She knows every line. Tonight she needs to write one.", hue: 340 },
  { id: "dream-eater", title: "The Dream Eater's Diary", rarity: "epic", blurb: "Entry one: I am so sorry about your nightmares.", hue: 290 },
  { id: "lantern-crew", title: "The Lantern Crew", rarity: "epic", blurb: "They chose each other. The sea did the rest.", hue: 50 },
  { id: "second-draft", title: "The Second Draft", rarity: "epic", blurb: "Everything you wrote wrong, rewritten kindly.", hue: 205 },
  // legendary
  { id: "book-of-books", title: "The Book of Books", rarity: "legendary", blurb: "It contains every other book. And itself.", hue: 42 },
  { id: "last-chapter", title: "The Last Chapter", rarity: "legendary", blurb: "Nobody has finished it. Nobody wants to.", hue: 350 },
  { id: "first-word", title: "The First Word", rarity: "legendary", blurb: "Before the story, there was a word.", hue: 55 },
  { id: "the-unwritten", title: "The Unwritten", rarity: "legendary", blurb: "Every story that almost was. It is still listening.", hue: 62 },
];

// ---------- shelves: finish a themed set of four books for a permanent bonus ----------
export interface Shelf { id: string; name: string; blurb: string; bonus: number; books: string[] }

export const SHELVES: Shelf[] = [
  { id: "slow-burn", name: "Slow Burn", blurb: "Love stories that take their time.", bonus: 0.06, books: ["ash-and-ember", "mixtape-summer", "enemy-stacks", "star-whisperer"] },
  { id: "dark-academia", name: "Dark Academia", blurb: "Candles, secrets and very strict headteachers.", bonus: 0.06, books: ["homeroom-ghost", "thornfield", "alchemists-apprentice", "phoenix-ledger"] },
  { id: "whodunits", name: "After Dark Mysteries", blurb: "Everyone has an alibi. Everyone is lying.", bonus: 0.06, books: ["study-shadows", "dead-letter-office", "lamplighters-secret", "dream-eater"] },
  { id: "sea-and-sky", name: "Sea & Lamplight", blurb: "Lighthouses, tides and drowned libraries.", bonus: 0.06, books: ["last-lighthouse", "treaty-tide", "paper-sailors", "sunken-library"] },
  { id: "night-sky", name: "Night Sky", blurb: "Maps, stars and long drives after midnight.", bonus: 0.06, books: ["midnight-observatory", "last-bus", "moon-cartographer", "storm-singer"] },
  { id: "wild-magic", name: "Wild Magic", blurb: "Forests that listen and foxes that remember.", bonus: 0.06, books: ["forgot-winter", "glass-forest", "clockwork-fox", "crown-of-ravens"] },
  { id: "cosy-chaos", name: "Cosy Chaos", blurb: "Low stakes, high drama, excellent snacks.", bonus: 0.06, books: ["salt-road", "ink-heist", "midnight-bakery", "understudy-queen"] },
  { id: "heartbreakers", name: "Heartbreakers", blurb: "Beautiful. Devastating. Read them anyway.", bonus: 0.06, books: ["paper-hearts", "wings-wax", "king-of-nothing", "letters-hollow"] },
  { id: "found-family", name: "Found Family", blurb: "Not related. Absolutely related.", bonus: 0.06, books: ["spare-room", "snow-day-cafe", "rooftop-choir", "lantern-crew"] },
  { id: "second-chances", name: "Second Chances", blurb: "It is never too late to send the letter.", bonus: 0.06, books: ["return-to-sender", "comeback-tour", "spring-again", "second-draft"] },
  { id: "the-legends", name: "The Legends", blurb: "The four books the Archive was built around.", bonus: 0.15, books: ["book-of-books", "last-chapter", "first-word", "the-unwritten"] },
];

export const shelfComplete = (s: Save, sh: Shelf) => sh.books.every((id) => (s.books[id] ?? 0) > 0);
export const shelvesComplete = (s: Save) => SHELVES.filter((sh) => shelfComplete(s, sh)).length;

export const bookById = (id: string) => BOOKS.find((b) => b.id === id) ?? EVENT_BOOKS.find((b) => b.id === id)!;

// ---------- crates ----------
export interface Crate { id: "plain" | "gilded"; name: string; blurb: string; weights: Record<CrateRarity, number> }
export const CRATES: Crate[] = [
  { id: "plain", name: "Dusty Crate", blurb: "Costs pages. Anything could be inside.", weights: { common: 70, rare: 24, epic: 5, legendary: 1 } },
  { id: "gilded", name: "Gilded Reliquary", blurb: "Costs gems. Always Rare or better.", weights: { common: 0, rare: 70, epic: 26, legendary: 4 } },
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
  { code: "NIGHTSHIFT", desc: "20 gems", status: "active", reward: { gems: 20 } },
  { code: "INKWELL", desc: "1 hour of pages", status: "active", reward: { pagesMinutes: 60, minPages: 5000 } },
  { code: "PLOTTWIST", desc: "2x pages for 20 minutes", status: "active", reward: { boostMinutes: 20 } },
  { code: "BOOKISH", desc: "15 gems", status: "active", reward: { gems: 15 } },
  { code: "BOOKTWO", desc: "2x pages for 25 minutes", status: "active", reward: { boostMinutes: 25 } },
  { code: "QUILLSTREET", desc: "18 gems", status: "active", reward: { gems: 18 } },
  { code: "LIBRARYCARD", desc: "45 minutes of pages", status: "active", reward: { pagesMinutes: 45, minPages: 3000 } },
  { code: "FINDERSKEEPERS", desc: "30 gems", status: "active", reward: { gems: 30 } },
  { code: "LAUNCH", desc: "Launch week gift (over)", status: "expired", reward: { gems: 50 } },
  { code: "BETA", desc: "Early reader thank-you (over)", status: "expired", reward: { boostMinutes: 60 } },
  { code: "ONCEUPONATIME", desc: "Secret: 50 gems", status: "secret", reward: { gems: 50 } },
  { code: "HAPPYENDING", desc: "Secret: 2 hours of pages", status: "secret", reward: { pagesMinutes: 120, minPages: 10000 } },
];

// ---------- achievements ----------
export interface Ach { id: string; name: string; desc: string; gems: number; secretCode?: string; test: (s: Save, d: Derived) => boolean }

const totalGens = (s: Save) => s.gens.reduce((a, b) => a + b, 0);
const booksOwned = (s: Save) => BOOKS.filter((b) => s.books[b.id]).length;

export const ACHIEVEMENTS: Ach[] = [
  { id: "a1", name: "Page One", desc: "Read your first page.", gems: 1, test: (s) => s.clicks >= 1 },
  { id: "a2", name: "Finger Workout", desc: "Read 500 times.", gems: 3, test: (s) => s.clicks >= 500 },
  { id: "a3", name: "Blister Warning", desc: "Read 5,000 times.", gems: 8, test: (s) => s.clicks >= 5000 },
  { id: "a4", name: "A Thousand Pages", desc: "Earn 1,000 pages.", gems: 2, test: (s) => s.lifePages >= 1e3 },
  { id: "a5", name: "A Million Pages", desc: "Earn 1,000,000 pages.", gems: 10, secretCode: "ONCEUPONATIME", test: (s) => s.lifePages >= 1e6 },
  { id: "a6", name: "A Billion Pages", desc: "Earn 1,000,000,000 pages.", gems: 30, test: (s) => s.lifePages >= 1e9 },
  { id: "a7", name: "Hired Help", desc: "Employ 10 staff.", gems: 3, test: (s) => totalGens(s) >= 10 },
  { id: "a8", name: "A Proper Staff", desc: "Employ 50 staff.", gems: 8, test: (s) => totalGens(s) >= 50 },
  { id: "a9", name: "Whole Town", desc: "Employ 200 staff.", gems: 20, test: (s) => totalGens(s) >= 200 },
  { id: "a10", name: "Shelf Started", desc: "Collect 3 different books.", gems: 3, test: (s) => booksOwned(s) >= 3 },
  { id: "a11", name: "Shelf Full", desc: "Collect 12 different books.", gems: 12, test: (s) => booksOwned(s) >= 12 },
  { id: "a12", name: "The Whole Library", desc: "Collect every standard book.", gems: 60, secretCode: "HAPPYENDING", test: (s) => booksOwned(s) >= BOOKS.length },
  { id: "a13", name: "Lucky Find", desc: "Find a Legendary book.", gems: 15, test: (s) => BOOKS.some((b) => b.rarity === "legendary" && s.books[b.id]) },
  { id: "a14", name: "Second Edition", desc: "Publish a New Edition.", gems: 10, test: (s) => s.editions >= 1 },
  { id: "a15", name: "Code Breaker", desc: "Redeem 3 codes.", gems: 5, test: (s) => s.codes.length >= 3 },
  { id: "a16", name: "Speed Reader", desc: "Reach 100 pages per second.", gems: 6, test: (_s, d) => d.cps >= 100 },
  { id: "a17", name: "Shelf Life", desc: "Complete a themed shelf.", gems: 10, test: (s) => shelvesComplete(s) >= 1 },
  { id: "a18", name: "Well Organised", desc: "Complete five shelves.", gems: 30, test: (s) => shelvesComplete(s) >= 5 },
  { id: "a19", name: "Head Librarian", desc: "Complete eight shelves.", gems: 40, test: (s) => shelvesComplete(s) >= 8 },
  { id: "a20", name: "Well Read", desc: "Read all sixteen story chapters.", gems: 25, test: (s) => s.story.read >= 16 },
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
