/** Daily quests: three small goals that change every day, plus a bonus for finishing all three. */
export type QuestMetric = "clicks" | "staff" | "crates" | "minutes";

export interface QuestDef { metric: QuestMetric; target: number; text: string }

const VARIANTS: Record<QuestMetric, { targets: number[]; text: (n: number) => string }> = {
  clicks: { targets: [75, 150, 300], text: (n) => `Read the tome ${n} times` },
  staff: { targets: [3, 6, 10], text: (n) => `Hire ${n} staff` },
  crates: { targets: [1, 2, 3], text: (n) => `Open ${n} crate${n === 1 ? "" : "s"}` },
  minutes: { targets: [5, 10, 15], text: (n) => `Spend ${n} minutes in the library` },
};
const METRICS = Object.keys(VARIANTS) as QuestMetric[];

export const QUEST_REWARD = { gems: 2, pagesMinutes: 3 };
export const QUEST_BONUS = { gems: 6, boostMinutes: 5 };

/** Small seeded generator, so every visitor gets the same quests on the same day. */
function seeded(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Today's three quests: three different kinds, each with a size picked for the day. */
export function dailyQuests(dayKey: string): QuestDef[] {
  const rng = seeded("quests:" + dayKey);
  const order = METRICS.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order.slice(0, 3).map((metric) => {
    const v = VARIANTS[metric];
    const target = v.targets[Math.floor(rng() * v.targets.length)];
    return { metric, target, text: v.text(target) };
  });
}
