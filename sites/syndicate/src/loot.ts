import type { Hero } from "./store";
import { rarityCap, prestigeBonus } from "./progression.ts";
import { hyperdrive } from "./shipyard.ts";
import { level99, type Place } from "./world.ts";
import { catalogItem, endgameItems, pick } from "./data/lootCatalog.ts";
export const rarity = [
  "Common",
  "Uncommon",
  "Rare",
  "Legendary",
  "Beskar / Triumphant",
];
export const colors = ["#fff", "#56ec91", "#6ebaff", "#ce91ff", "#ff6367"];
export const rolls = [2, 2, 4, 6, 8];
export const slots = [
  "Primary Weapon",
  "Special Weapon",
  "Heavy Weapon",
  "Armor",
  "Helmet",
  "Cloak/Utility",
];
export const traits = [
  "HP",
  "Attack",
  "Defense",
  "Credits",
  "XP",
  "Crit",
  "Evade",
] as const;
export type Stat = (typeof traits)[number];
export type Perk = [Stat, number];
export type Gear = {
  id: number;
  name: string;
  slot: number;
  tier: number;
  perks: Perk[];
  locked: boolean;
  equipped: boolean;
  value: number;
  rating?: number;
  mod?: { index: number; count: number };
  training?: boolean;
  set?: number;
  plus?: number;
};
// Level 99 sets, dropped only in Coruscant 1313 (0) and The Maw (1). Every
// piece has a named perk on top of its eight rolls.
type Bonus = { need: number; perk: Perk };
export const sets: {
  name: string;
  planet: number;
  pieces: { name: string; perk: string; stat: Perk }[];
  bonuses: Bonus[];
}[] = [
  {
    name: "Underworld Regent",
    planet: 5,
    pieces: [
      { name: "Regent's Verdict", perk: "Final Word", stat: ["Attack", 3] },
      { name: "Level 1313 Arbiter", perk: "Blackout", stat: ["Attack", 3] },
      { name: "Undercity Reckoning", perk: "Collapse", stat: ["Attack", 3] },
      { name: "Regent's Mantleplate", perk: "Tribute", stat: ["Credits", 5] },
      { name: "Crown of the Undercity", perk: "Cold Read", stat: ["Crit", 2] },
      { name: "Neon Shroud", perk: "Vanishing Act", stat: ["Evade", 2] },
    ],
    bonuses: [
      { need: 2, perk: ["Attack", 8] },
      { need: 4, perk: ["Crit", 4] },
      { need: 6, perk: ["Attack", 15] },
    ],
  },
  {
    name: "Event Horizon",
    planet: 6,
    pieces: [
      { name: "Tidal Lance", perk: "Undertow", stat: ["Attack", 2] },
      { name: "Accretion Rifle", perk: "Red Shift", stat: ["Attack", 2] },
      { name: "Singularity Charge", perk: "Implosion", stat: ["Attack", 2] },
      { name: "Hollow Star Plate", perk: "Dense Core", stat: ["HP", 6] },
      { name: "Riftwatcher Helm", perk: "Lensing", stat: ["Defense", 6] },
      { name: "Gravity Veil", perk: "Slipstream", stat: ["XP", 3] },
    ],
    bonuses: [
      { need: 2, perk: ["HP", 10] },
      { need: 4, perk: ["Defense", 15] },
      { need: 6, perk: ["HP", 20] },
    ],
  },
];
export const setCount = (h: Hero, set: number) =>
  h.gear.filter((g) => g.equipped && g.set === set).length;
export const exclusiveChance = [0, 0, 0, 0.015, 0.03, 0.06];
// Share of those drops that come from the catalog instead of the sector's set.
export const endgameShare = 1 / 3;
// The extra perk on Syndicate and Level 99 catalog exclusives.
export const signature = (g: Gear) =>
  g.tier === 4 ? catalogItem(g.name)?.signature : undefined;
const signed = (h: Hero, key: "lp" | "drop") =>
  h.gear.reduce((n, g) => n + ((g.equipped && signature(g)?.[key]) || 0), 0);
export const dropBonus = (h: Hero) => 1 + signed(h, "drop") / 100;
export const bikes = [
  {
    name: "Dustrunner",
    perks: [
      ["Evade", 4],
      ["Credits", 10],
    ] as Perk[],
  },
  {
    name: "Viper Swoop",
    perks: [
      ["XP", 15],
      ["Defense", -5],
    ] as Perk[],
  },
  {
    name: "Pyke Slipstream",
    perks: [
      ["XP", 18],
      ["Evade", 5],
    ] as Perk[],
  },
  {
    name: "Obsidian Swoop",
    perks: [
      ["Attack", 20],
      ["Credits", 15],
    ] as Perk[],
  },
];
export function kit() {
  return {
    balance: 1,
    faction: -1,
    pledgeUntil: 0,
    rep: [0, 0, 0],
    rewards: [] as number[],
    badges: [] as number[],
    titleId: -1,
    victories: [] as number[],
    lpTenths: 0,
    clears: {} as Record<string, number>,
    elites: {} as Record<string, number[]>,
    grandfathered: [] as string[],
    restUntil: 0,
    bossPaid: 0,
    prestige: 0,
    pacing: 1,
    rimRank: 0,
    rimXp: 0,
    raid: {
      hour: -1,
      damage: 0,
      last: 0,
      hits: 0,
    } as {
      hour: number;
      damage: number;
      last: number;
      hits: number;
      xp?: number;
      credits?: number;
    },
    streak: 0,
    checkDay: "",
    puckDay: "",
    counts: {} as Record<string, number>,
    paid: [] as number[],
    gear: [] as Gear[],
    mail: [] as Gear[],
    salvage: 0,
    scrapped: [] as Gear[],
    presets: Array<import("./workbench").Preset | null>(3).fill(null),
    serial: 0,
    boxes: [0, 0, 0, 0, 0],
    bike: -1,
    bikes: [] as number[],
    deaths: 0,
    xpCarry: 0,
    creditCarry: 0,
    dossiers: {} as Record<string, number>,
    boosts: { XP: 0, Credits: 0, Boss: 0, Attack: 0, Loot: 0 },
    lpSpent: 0,
    modules: [0, 0, 0, 0],
    chips: 0,
    signals: {} as Record<string, number>,
    bacta: 0,
    cosmetics: [] as number[],
    honor: -1,
    crest: -1,
    day: "",
    dailyKills: 0,
    claimed: false,
    missions: 0,
    emblem: false,
    crewRank: 0,
  };
}
export const rollBonus = (rating: number) =>
  Math.min(7, Math.floor(Math.sqrt(rating / 32)));
export const itemPower = (g: Gear) =>
  g.rating ?? g.perks.reduce((sum, [, v]) => sum + v, 0);
export function rollPerk(tier: number, h: Hero, except?: Stat): Perk {
  const pool = traits.filter((t) => t !== except);
  return [
    pool[Math.floor(Math.random() * pool.length)],
    [1, 3, 5, 8, 11][tier] +
      Math.floor(Math.random() * 3) +
      rollBonus(power(h)),
  ];
}
export const power = (h: Hero) =>
  Math.round(
    h.level * 4 +
      Math.min(100, (5 * h.wins) / Math.max(1, h.deaths)) +
      h.gear.filter((g) => g.equipped).reduce((n, g) => n + itemPower(g), 0),
  );
// Expected equipped Power per slot. Excess combat stats keep a tenth of their
// value until the wearer grows into the gear. Economy perks remain independent.
export const benchmark = (level: number) =>
  11.5 * (Math.sqrt(level) - 1) + 0.16 * (level - 1);
// What an item's Power adds before perks: Attack, or HP and Defense.
export const baseStats = (g: Gear): Perk[] =>
  g.slot < 3
    ? [["Attack", itemPower(g) * 0.45]]
    : [
        ["HP", itemPower(g) * 0.36],
        ["Defense", itemPower(g) * 0.2],
      ];
export const maxPlus = 10;
export const plusPercent = 2;
export const plusStats = (g: Gear, plus = g.plus ?? 0): Perk[] =>
  baseStats(g).map(([key, v]) => [key, (v * plus * plusPercent) / 100]);
export function stats(h: Hero) {
  const s = {
    HP: 0,
    Attack: 0,
    Defense: 0,
    Credits: 0,
    XP: 0,
    Crit: 0,
    Evade: 0,
  };
  for (const g of h.gear) {
    if (!g.equipped || g.training) continue;
    for (const [k, v] of baseStats(g)) s[k] += v;
    for (const [k, v] of g.perks) s[k] += v;
  }
  const limit = benchmark(h.level);
  for (const key of ["HP", "Attack", "Defense", "Crit", "Evade"] as const) {
    const ceiling = {
      HP: 16 + 2.35 * limit,
      Attack: 16 + 2.6 * limit,
      Defense: 12 + 1.75 * limit,
      Crit: 5 + limit * 0.45,
      Evade: 4 + limit * 0.32,
    }[key];
    s[key] = Math.round(
      Math.min(s[key], ceiling) + 0.1 * Math.max(0, s[key] - ceiling),
    );
  }
  s.XP = Math.min(65, s.XP);
  s.Credits = Math.min(80, s.Credits);
  for (const [k, v] of bikes[h.bike]?.perks ?? []) s[k] += v;

  s.Crit = Math.min(25, s.Crit) + (h.faction === 2 ? 10 : 0);
  s.XP += boost(h, "XP");
  s.Credits += boost(h, "Credits");
  s.Evade = Math.min(15, s.Evade);
  // Upgrades are bought, so they count in full above the gear caps.
  const bought = { ...s };
  for (const g of h.gear)
    if (g.equipped && g.plus) for (const [k, v] of plusStats(g)) bought[k] += v;
  for (const key of ["HP", "Attack", "Defense"] as const)
    s[key] = Math.round(bought[key]);
  // Exclusive perks and set bonuses sit on top of the gear caps.
  for (const g of h.gear)
    if (g.equipped && g.set !== undefined) {
      const [key, value] = sets[g.set].pieces[g.slot].stat;
      s[key] += value;
    } else if (g.equipped)
      for (const [key, value] of signature(g)?.stats ?? []) s[key] += value;
  sets.forEach(({ bonuses }, i) => {
    const worn = setCount(h, i);
    for (const { need, perk } of bonuses)
      if (worn >= need) s[perk[0]] += perk[1];
  });
  return s;
}
export const equipped = (h: Hero, slot: number) =>
  h.gear.find((g) => g.slot === slot && g.equipped);
export const capacity = 36;
export function grant(
  h: Hero,
  tier: number,
  slot = Math.floor(Math.random() * 6),
  name = "",
  fixed?: Perk[],
  mail = false,
) {
  const perks =
    fixed ?? Array.from({ length: rolls[tier] }, () => rollPerk(tier, h));
  const item: Gear = {
    id: ++h.serial,
    name: name || pick(tier, slot),
    tier,
    slot,
    perks,
    rating: perks.reduce((sum, [, v]) => sum + v, 0),
    equipped: false,
    locked: false,
    value: name ? 5 : [20, 40, 90, 220, 600][tier],
    training: name === "Training Blaster",
  };
  if (mail || h.gear.length >= capacity) h.mail = [...h.mail, item];
  else h.gear.push(item);
  return item;
}
// Prefers slots this hero has not collected yet.
export function grantExclusive(h: Hero, random = Math.random) {
  const set = sets.findIndex((s) => s.planet === h.place.planet);
  if (set < 0 || h.level < 99) return;
  const owned = new Set(
    [...h.gear, ...h.mail].filter((g) => g.set === set).map((g) => g.slot),
  );
  const open = slots.map((_, i) => i).filter((i) => !owned.has(i));
  const pool = open.length ? open : slots.map((_, i) => i);
  const slot = pool[Math.floor(random() * pool.length)];
  const item = grant(h, 4, slot, sets[set].pieces[slot].name);
  item.set = set;
  item.value = 600;
  return item;
}
// The six Level 99 catalog items, unowned slots first.
export function grantEndgame(h: Hero, random = Math.random) {
  if (!level99(h.place) || h.level < 99) return;
  const owned = new Set([...h.gear, ...h.mail].map((g) => g.name));
  const open = endgameItems.filter((i) => !owned.has(i.name));
  const pool = open.length ? open : endgameItems;
  const { slot, name } = pool[Math.floor(random() * pool.length)];
  const item = grant(h, 4, slot, name);
  item.value = 600;
  return item;
}
export type Gains = { gear: Gear[]; boxes: { tier: number; count: number }[] };
// Ids only grow, so returned or claimed items never count as new.
export const gains = (old: Hero, next: Hero): Gains => ({
  gear:
    next.serial > old.serial
      ? [...next.gear, ...next.mail].filter((g) => g.id > old.serial)
      : [],
  boxes: next.boxes
    .map((n, tier) => ({ tier, count: n - old.boxes[tier] }))
    .filter((b) => b.count > 0),
});
// Every sealed reward passes through here, so no source can skip a gate.
export function box(h: Hero, wanted: number) {
  const tier = Math.min(wanted, rarityCap(h.level));
  h.boxes = [...h.boxes];
  h.boxes[tier]++;
  h.contraband++;
  h.unread++;
  return tier;
}
export function boost(h: Hero, key: "XP" | "Credits") {
  return key === "XP"
    ? (h.faction === 2 ? 10 : 0) +
        Number(h.badges.includes(0)) +
        Number(h.badges.includes(3)) +
        Number(h.crewRank >= 2)
    : (h.faction === 0 ? 10 : 0) +
        Number(h.badges.includes(1)) +
        Number(h.crewRank >= 1);
}
export function nav(h: Hero, amount: number) {
  const tenths =
    h.lpTenths +
    Math.round(
      amount *
        ((h.faction === 1 ? 1 : 0) +
          0.3 * h.modules[hyperdrive] +
          signed(h, "lp") / 10),
    );
  h.lpTenths = tenths % 10;
  return amount + Math.floor(tenths / 10);
}
// Beskar odds per drop before Prestige. The level gate applies afterwards.
export const redChance = (place: Place) =>
  level99(place) ? 0.04 : place.planet === 4 ? 0.015 : 0.005;
export const magnetBonus = 25;
export function roll(r: number, h: Hero, now = Date.now()) {
  const lift =
    1 + (prestigeBonus(h) + (h.boosts.Loot > now ? magnetBonus : 0)) / 100;
  const red = redChance(h.place) * lift;
  const purple = red + 0.05 * lift;
  const blue = purple + 0.17 * lift + (h.badges.includes(2) ? 0.01 : 0);
  return r < red ? 4 : r < purple ? 3 : r < blue ? 2 : r < blue + 0.32 ? 1 : 0;
}
export const today = (now: number) => new Date(now).toISOString().slice(0, 10);

export function track(h: Hero, now: number, key: string, count = 1) {
  if (h.level < 20) return;
  const stamp = today(now);
  const counts = h.puckDay === stamp ? h.counts : {};
  if (h.puckDay !== stamp) h.paid = [];
  h.puckDay = stamp;
  h.counts = { ...counts, [key]: (counts[key] ?? 0) + count };
}
