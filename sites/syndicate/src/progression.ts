import type { Hero } from "./hero";

export const maxLevel = 99;
// Minimum hero level for each rarity, Common through Beskar.
export const gates = [1, 3, 10, 25, 50];
export const factionRedLevel = 60;
export const topRankLevel = 60;
export const rarityCap = (level: number) =>
  gates.reduce((top, need, tier) => (level >= need ? tier : top), 0);

// Levels 1–25 keep the original curve. The multiplier ramps in over ten levels.
export const baseGoal = (level: number) =>
  Math.floor(190 * Math.pow(level, 2.35) + 120 * level);
export const marathon = (level: number) =>
  1 + 1.85 * Math.min(1, Math.max(0, (level - 24) / 10));
export const xpGoal = (level: number) =>
  Math.floor(baseGoal(level) * marathon(level));

// Prestige ranks never end. Their combat bonuses stop at the cap.
export const prestigeCap = 20;
export const prestigeGoal = (rank: number) => 12000000 + 3000000 * rank;
export const prestigeBonus = (h: Pick<Hero, "rimRank">) =>
  Math.min(prestigeCap, h.rimRank);
export function addPrestige(
  h: Pick<Hero, "rimRank" | "rimXp">,
  xp: number,
): number {
  const before = h.rimRank;
  h.rimXp += xp;
  while (h.rimXp >= prestigeGoal(h.rimRank)) {
    h.rimXp -= prestigeGoal(h.rimRank);
    h.rimRank++;
  }
  return h.rimRank - before;
}
// One XP line for every screen: the next level, then the next Prestige rank.
export function nextGoal(h: Pick<Hero, "level" | "xp" | "rimRank" | "rimXp">) {
  const capped = h.level >= maxLevel;
  const value = capped ? h.rimXp : h.xp,
    max = capped ? prestigeGoal(h.rimRank) : xpGoal(h.level);
  return {
    value,
    max,
    left: max - value,
    long: capped
      ? "Prestige Rank " + (h.rimRank + 1)
      : "Level " + (h.level + 1),
    short: capped ? "Prestige " + (h.rimRank + 1) : "Lv " + (h.level + 1),
  };
}
