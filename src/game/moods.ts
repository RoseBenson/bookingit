// Sound moods. This file is only data and rules, so it can be tested. The sound itself is made in ambient.ts.

export type MoodId = "dawn" | "daylight" | "hearth" | "midnight" | "winter" | "love" | "spring" | "summer" | "school" | "spooky" | "cozy";

/** How often each little sound happens, per minute, on average. */
export interface MoodEvents {
  chime?: number; // a bell-like note from the mood's scale
  pluck?: number; // a soft plucked note
  pageTurn?: number;
  clock?: number; // tick, tock
  owl?: number;
  creak?: number;
  whisper?: number;
  crackle?: number; // fireplace pops
  scratch?: number; // pencil on paper
}

export interface Mood {
  id: MoodId;
  name: string;
  blurb: string;
  root: number; // MIDI note of the home pitch
  scale: number[]; // semitones above the root, for melodic notes
  chord: number[]; // semitones above the root, for the drone
  hush: number; // 0 to 1, the quiet room tone under everything
  warmth: number; // low-pass cutoff in Hz for the drone: lower is darker
  events: MoodEvents;
  beds: { rain?: number; wind?: number; shimmer?: number }; // continuous textures, 0 to 1
}

const MAJOR_PENT = [0, 2, 4, 7, 9];
const MINOR_PENT = [0, 3, 5, 7, 10];

export const MOODS: Mood[] = [
  { id: "dawn", name: "First Light", blurb: "Soft chimes and a breeze through the stacks.", root: 57, scale: MAJOR_PENT, chord: [0, 7, 12, 16], hush: 0.25, warmth: 1500, events: { chime: 5, pageTurn: 3 }, beds: { wind: 0.12 } },
  { id: "daylight", name: "Reading Room", blurb: "A ticking clock and the turn of a page.", root: 55, scale: [0, 2, 4, 5, 7, 9, 10], chord: [0, 7, 12, 14], hush: 0.3, warmth: 1300, events: { pageTurn: 5, clock: 6, chime: 2 }, beds: {} },
  { id: "hearth", name: "By the Fire", blurb: "Crackling embers and a low, warm hum.", root: 50, scale: [0, 2, 3, 5, 7, 9, 10], chord: [0, 7, 12, 15], hush: 0.3, warmth: 900, events: { crackle: 45, pageTurn: 3, clock: 3 }, beds: {} },
  { id: "midnight", name: "Midnight Stacks", blurb: "A dark drone, a distant owl and wind at the windows.", root: 45, scale: [0, 2, 3, 5, 7, 8, 10], chord: [0, 7, 12, 15], hush: 0.35, warmth: 700, events: { clock: 10, owl: 1.5, pageTurn: 1.5, chime: 1 }, beds: { wind: 0.35 } },
  { id: "winter", name: "Snowed In", blurb: "Icy bells and a cold wind.", root: 52, scale: [0, 2, 4, 6, 7, 9, 11], chord: [0, 7, 12, 16], hush: 0.28, warmth: 1100, events: { chime: 9, pageTurn: 2 }, beds: { wind: 0.45 } },
  { id: "love", name: "Love Letters", blurb: "Warm plucked notes and gentle bells.", root: 53, scale: MAJOR_PENT, chord: [0, 7, 12, 16, 19], hush: 0.25, warmth: 1800, events: { pluck: 8, chime: 3 }, beds: {} },
  { id: "spring", name: "Spring Shower", blurb: "Light rain and bright, bouncing notes.", root: 55, scale: MAJOR_PENT, chord: [0, 7, 12, 16], hush: 0.25, warmth: 1700, events: { pluck: 10, chime: 4 }, beds: { rain: 0.22 } },
  { id: "summer", name: "Long Afternoon", blurb: "Warm air, cicadas and slow pages.", root: 50, scale: [0, 2, 4, 5, 7, 9, 10], chord: [0, 7, 12, 14], hush: 0.28, warmth: 1500, events: { chime: 3, pageTurn: 3 }, beds: { shimmer: 0.25, wind: 0.1 } },
  { id: "school", name: "After the Bell", blurb: "Pencils scratching and a busy clock.", root: 57, scale: MAJOR_PENT, chord: [0, 7, 12], hush: 0.3, warmth: 1300, events: { pageTurn: 6, clock: 8, scratch: 6 }, beds: {} },
  { id: "spooky", name: "The Haunting", blurb: "Creaking boards, whispers and a restless wind.", root: 42, scale: [0, 1, 3, 5, 7, 8, 10], chord: [0, 1, 6, 7], hush: 0.35, warmth: 600, events: { creak: 4, whisper: 3, owl: 1, chime: 1.5 }, beds: { wind: 0.5 } },
  { id: "cozy", name: "Rainy Window", blurb: "Rain on the glass and a crackling fire.", root: 48, scale: MINOR_PENT, chord: [0, 7, 12, 15, 22], hush: 0.28, warmth: 800, events: { pageTurn: 3, crackle: 25 }, beds: { rain: 0.45 } },
];

export const MOOD_IDS = MOODS.map((m) => m.id);
export const moodById = (id: string): Mood => MOODS.find((m) => m.id === id) ?? MOODS[1];

/** The mood that fits the hour of the day (local time, 0 to 23). */
export function timeMood(hour: number): MoodId {
  if (hour >= 5 && hour < 11) return "dawn";
  if (hour >= 11 && hour < 17) return "daylight";
  if (hour >= 17 && hour < 21) return "hearth";
  return "midnight";
}

/** Auto mode: a festival's own sound while it's on, otherwise the hour of the day. */
export function autoMood(now: number, festivalId: string | null): MoodId {
  if (festivalId && MOOD_IDS.includes(festivalId as MoodId)) return festivalId as MoodId;
  return timeMood(new Date(now).getHours());
}

export interface AmbientSettings { on: boolean; volume: number; mood: "auto" | MoodId }
export const DEFAULT_AMBIENT: AmbientSettings = { on: false, volume: 0.5, mood: "auto" };
