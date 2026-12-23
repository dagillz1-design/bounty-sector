import type { Hero } from "./hero";
import { bikes, grant } from "./loot.ts";

export const factions = [
  {
    name: "Hutt Cartel",
    bonus: "+10% Credits",
    stock: "Heavy weapons and armor",
  },
  {
    name: "Pyke Syndicate",
    bonus: "+10% LP and Contraband drop rate",
    stock: "Speeder bikes and utility gear",
  },
  {
    name: "Black Sun",
    bonus: "+10% XP and +10 points of critical chance",
    stock: "Ion rifles and disruptors",
  },
];
export const bossHP = 600000;
export const raidShare = 2;
export const raidHits = 25;
// One attack is not participation. Reach 2% of the boss or 25 attacks.
export const qualified = (raid: Hero["raid"]) =>
  raid.damage >= (bossHP * raidShare) / 100 || raid.hits >= raidHits;
export const rank = (rep: number) => Math.min(10, 1 + Math.floor(rep / 100));
export function pledge(h: Hero, i: number, now = Date.now()) {
  if (!factions[i] || h.faction === i || now < h.pledgeUntil) return false;
  h.faction = i;
  h.pledgeUntil = now + 86400000;
  return "Pledged to " + factions[i].name;
}
export function reputation(h: Hero, n: number) {
  const i = h.faction;
  if (i < 0 || h.rep[i] >= 900) return "";
  const before = h.rep[i];
  h.rep = [...h.rep];
  h.rep[i] = Math.min(900, before + n);
  return (
    "+" +
    (h.rep[i] - before) +
    " " +
    factions[i].name +
    " rep" +
    (rank(before) < rank(h.rep[i]) ? " • Rank " + rank(h.rep[i]) : "")
  );
}
type Reward = { name: string; slot: number; bike?: number };
export const thresholds = [3, 6, 10];
export const stock: Reward[][] = [
  [
    { name: "Cartel Siege Rocket", slot: 2 },
    { name: "Vaultkeeper Plate", slot: 3 },
    { name: "Palace Breaker", slot: 2 },
  ],
  [
    { name: bikes[2].name, slot: -1, bike: 2 },
    { name: "Spice Runner Cloak", slot: 5 },
    { name: bikes[3].name, slot: -1, bike: 3 },
  ],
  [
    { name: "Eclipse Ion Rifle", slot: 1 },
    { name: "Vigo Disruptor", slot: 1 },
    { name: "Midnight Ion Lance", slot: 1 },
  ],
];
export function redeemStock(h: Hero, i: number) {
  const item = stock[h.faction]?.[i],
    key = h.faction * 3 + i;
  if (
    !item ||
    h.rewards.includes(key) ||
    rank(h.rep[h.faction]) < thresholds[i]
  )
    return false;
  h.rewards.push(key);
  if (item.bike !== undefined) {
    h.bikes.push(item.bike);
    return item.name + " • Inventory";
  }
  const gear = grant(h, 4, item.slot, item.name);
  return (
    item.name + (h.gear.includes(gear) ? " • Inventory" : " • Holo-Courier")
  );
}

export const medals = [
  {
    goal: 1000,
    label: "Eliminate 1,000 enemies",
    title: "Rim Reaper",
    bonus: "XP",
  },
  {
    goal: 99,
    label: "Max a bounty dossier",
    title: "Archivist",
    bonus: "Credits",
  },
  {
    goal: 10,
    label: "Defeat 10 World Bosses",
    title: "Giant Slayer",
    bonus: "Rare Drop",
  },
  {
    goal: 50,
    label: "Reach Lv 50 in Death Mark",
    title: "Deathless",
    bonus: "XP",
  },
];
export function milestones(heroes: Hero[], now: number) {
  const hours = new Set<number>();
  let kills = 0,
    dossier = 0,
    marked = 0;
  for (const h of heroes) {
    kills += h.wins;
    for (const level of Object.values(h.dossiers))
      dossier = Math.max(level, dossier);
    if (h.marked) marked = Math.max(marked, h.level);
    for (const hour of h.victories) hours.add(hour);
    // Hunters deal 600,000 damage per hour, one HP every 6 ms.
    if (
      qualified(h.raid) &&
      now >= h.raid.hour * 3600000 + (bossHP - h.raid.damage) * 6
    )
      hours.add(h.raid.hour);
  }
  return [kills, dossier, hours.size, marked];
}
export function claim(
  heroes: Hero[],
  active: number,
  i: number,
  now = Date.now(),
) {
  const h = heroes.find((x) => x.id === active);
  if (
    !h ||
    !medals[i] ||
    h.badges.includes(i) ||
    milestones(heroes, now)[i] < medals[i].goal
  )
    return false;
  const badges = [...h.badges, i];
  return heroes.map((x) => ({
    ...x,
    badges,
    ...(x === h ? { beskar: x.beskar + 5, titleId: i } : {}),
  }));
}
