import {
  kit,
  benchmark,
  boost,
  nav,
  stats,
  equipped,
  roll,
  box,
  dropBonus,
  endgameShare,
  grantEndgame,
  grantExclusive,
  exclusiveChance,
  rarity,
  today,
  track,
} from "./loot.ts";
import {
  address,
  level99,
  minTier,
  quota,
  sectorStatus,
  type Place,
} from "./world.ts";
import { reputation } from "./syndicates.ts";
import { hyperdrive, generator, cargo, targeting } from "./shipyard.ts";
import { xpGoal, maxLevel, addPrestige, prestigeBonus } from "./progression.ts";
import type { Hero, Draft } from "./store";
export const specs = {
  "Bounty Hunter": ["Tracker", "Demolitionist"],
  Enforcer: ["Mercenary", "Heavy Gunner"],
  Smuggler: ["Gunslinger", "Slicer"],
} as const;
export type Spec = (typeof specs)[keyof typeof specs][number];
export const effects: Record<Spec, string> = {
  Tracker: "Critical strike • 9× damage",
  Demolitionist: "Blast all targets • 6× damage",
  Mercenary: "Fully restore HP and shield",
  "Heavy Gunner": "Triple damage for 6 attacks",
  Gunslinger: "Five rapid hits • 1.5× each",
  Slicer: "4× strike • steal credits and contraband",
};
export const weapons = ["Blaster Pistol", "Ion Rifle", "Wrist Rocket"] as const;
export type Action =
  0 | 1 | 2 | "cover" | "flee" | "super" | "patrol" | { target: Enemy };
export type Impact = {
  heavyStrike: boolean;
  weapon: 0 | 1 | 2 | "super";
  crit: boolean;
  doubleShield: boolean;
  broke: boolean;
  dealt: number;
  incoming: number;
};
export type Enemy = {
  paidTaps?: number;
  ambush?: boolean;
  revived?: boolean;
  shieldMax?: number;
  covers?: number;
  coverWait?: number;
  budget?: number;
  turn?: {
    label: string;
    dealt: number;
    incoming: number;
    xp: number;
    credits: number;
  };
  name: string;
  tier: number;
  boss: boolean;
  hp: number;
  max: number;
  shield: number;
  guard: number;
  power: number;
};
export function loadout(role: Draft["role"]) {
  return {
    ...kit(),
    heat: 0,
    shield: 8,
    cells: 5,
    ordnance: 2,
    contraband: 0,
    wins: 0,
    superAt: 0,
    ready: 0,
    burst: 0,
    enemy: null as Enemy | null,
    locks: {} as Record<string, number>,
    spec: specs[role][0] as Spec,
    log: [] as string[],
  };
}
export { xpGoal } from "./progression.ts";
export const tierHP = [0, 1, 1.7, 2.8, 4.2, 6];
export const tierAttack = [0, 1, 1.45, 2, 2.55, 3.1];
export const tierReward = [0, 1, 1.55, 2.4, 3.8, 6];
export function threat({ planet, region, site }: Hero["place"]) {
  if (planet)
    return [
      [0],
      [12, 17, 23, 28],
      [28, 35, 42, 48],
      [48, 55, 62, 68],
      [68, 76, 84, 90],
      [99, 103, 107],
      [108, 112, 116],
    ][planet][site];
  if (region === 1) return [1, 2, 2, 3, 4, 5, 6, 8, 10, 12, 14, 15][site];
  return [1, 1, 7, 99, 105][region];
}
// Tiers I to III pay up to 20% fewer Credits from Nar Shaddaa onward. Bosses
// and Tiers IV and V keep their full bounty.
export const creditRate = (zone: number) =>
  1 - 0.2 * Math.min(1, Math.max(0, (zone - 15) / 45));
export const shieldCap = (level: number) => Math.min(25, 7 + level);
export const baseHP = (level: number) => 100 + 5 * (level - 1);
const baseAttack = (level: number) => 10 + 0.65 * (level - 1);
export const maxHP = (h: Hero) =>
  Math.round(
    baseHP(h.level) *
      (1 + stats(h).HP / 100) *
      (1 + prestigeBonus(h) / 100) *
      (1 + 0.02 * h.modules[generator]) *
      (h.role === "Enforcer" ? 1.05 : 1),
  );
export const attackPower = (h: Hero, perks = stats(h)) =>
  Math.round(
    baseAttack(h.level) *
      (1 + perks.Attack / 100) *
      (1 + prestigeBonus(h) / 100) *
      (h.role === "Bounty Hunter" ? 1.05 : 1),
  );
export const overchargeBonus = 15;
export const bossStimBonus = 25;
// Timed and ship bonuses. They multiply the attack shown on the Hero page.
export const surge = (h: Hero, boss: boolean, now: number) =>
  (1 + (h.boosts.Attack > now ? overchargeBonus : 0) / 100) *
  (boss
    ? 1 +
      (3 * h.modules[targeting] + (h.boosts.Boss > now ? bossStimBonus : 0)) /
        100
    : 1);
export function mitigate(raw: number, defense: number) {
  return Math.ceil(
    Math.max(0.2 * raw, (raw * 100) / (100 + 1.4 * Math.max(-5, defense))),
  );
}
export function takeHit(h: Hero, attack: number, heavy: boolean) {
  const raw = attack * (h.marked ? 3 : 1) * (heavy ? 1.5 : 1);
  const hit = mitigate(raw, stats(h).Defense);
  h.hp -= Math.max(0, hit - h.shield);
  h.shield = Math.max(0, h.shield - hit);
  return hit;
}
export const defeatMs = 15000;
// Losing ends every fight for a while, World Bosses included. Ship modules
// shorten Flee recovery only.
export function retreat(h: Hero, now: number) {
  h.deaths++;
  h.enemy = null;
  h.burst = 0;
  h.heat = 0;
  h.place = { planet: 0, region: 0, site: 0 };
  h.hp = maxHP(h);
  h.shield = shieldCap(h.level);
  h.restUntil = h.ready = now + defeatMs;
  return (
    "Defeated • Retreated to Mos Eisley Spaceport • recovering for " +
    defeatMs / 1000 +
    "s • Heat reset • Gear retained"
  );
}
export function encounter(
  level: number,
  tier: number,
  name: string,
  heat: number,
  boss: boolean,
) {
  const rating = benchmark(level);
  const attack = baseAttack(level) * (1 + 0.022 * rating);
  const hp = baseHP(level) * (1 + 0.0194 * rating);
  const max = Math.round(attack * (boss ? 10 : 6) * tierHP[tier]);
  const shield =
    tier >= 2 || boss || /Droid|Imperial|Death Trooper/.test(name)
      ? Math.round(attack * (boss ? 2 : 1))
      : 0;
  const guard = boss ? Math.round(attack) : 0;
  const power = Math.round(
    (hp * (0.034 + 0.00008 * level) + Math.min(4, level * 0.45)) *
      (1 + 0.014 * 1.46 * rating) *
      tierAttack[tier] *
      (1 + heat * 0.0025),
  );
  return {
    name,
    tier,
    boss,
    hp: max,
    max,
    shield,
    shieldMax: shield,
    guard,
    power,
    budget: max + shield + guard,
    paidTaps: 0,
  };
}
export function spawnTier(end: boolean, heat: number, r: number) {
  if (end) return r < 0.1 + 0.002 * heat ? 5 : r < 0.4 + 0.003 * heat ? 4 : 3;
  const t = heat / 100;
  return r < 0.005 + 0.055 * t
    ? 5
    : r < 0.02 + 0.15 * t
      ? 4
      : r < 0.055 + 0.32 * t
        ? 3
        : r < 0.16 + 0.56 * t
          ? 2
          : 1;
}
export const title = (e: Enemy) =>
  e.name + ["", "", " II", " III", " IV", " V"][e.tier];
export const names = [
  "Tusken Raider",
  "Jawa Scavenger",
  "Rodian Thug",
  "Pyke Enforcer",
  "Rogue IG-Droid",
  "Gamorrean Guard",
  "Imperial Scout",
  "Death Trooper",
  "Rival Guild Hunter",
  "Syndicate Enforcer",
  "Shadow Droid",
  "Maw Horror",
  "Rogue Bounty King",
];
export const pools = [
  [0, 1, 2, 4, 5, 6, 8],
  [2, 3, 4, 5, 8],
  [3, 4, 6, 7],
  [2, 3, 6, 7],
  [4, 7, 8],
  [9, 10, 12],
  [10, 11, 12],
];
// Tatooine charts are common knowledge, and new heroes sell theirs for less.
// Rates rise from Level 15 to full value at Level 25. Death Mark starts lower
// because its tougher targets already pay more per kill.
export const lpRate = (h: Pick<Hero, "level" | "place" | "marked">) => {
  const low = h.marked ? 0.22 : 0.3;
  const local = !h.place.planet && !level99(h.place);
  const growth = Math.min(1, Math.max(0, (h.level - 15) / 10));
  return local ? low : low + (1 - low) * growth;
};
export function record(h: Hero, message: string) {
  h.log = [message, ...h.log].slice(0, 60);
  return h;
}
export const fleePercent = 25;
export const recoveryMs = 15000;
export const recovery = (h: Hero) => recoveryMs - 2000 * h.modules[hyperdrive];
export const ambushHeat = 50;
export const ambushChance = 0.08;
// Scouting only looks. It works during recovery and never reveals an ambush.
export function scout(h: Hero, now = Date.now(), random = Math.random) {
  const pool = pools[h.place.planet]
    .map((i) => names[i])
    .filter((n) => !(h.locks[n] > now));
  if (!pool.length) return null;
  const name = pool[Math.floor(random() * pool.length)];
  const tier = Math.max(
    minTier(h.marked, h.place),
    spawnTier(h.place.planet >= 5, h.heat, random()),
  );
  const boss = h.wins % 5 === 4;
  const enemy: Enemy = encounter(threat(h.place), tier, name, h.heat, boss);
  // Preserve the fraction already cleared on this fifth kill, even after
  // changing sector or tier. Only the remaining fraction pays out.
  if (boss && h.bossPaid > 0) {
    let cleared = Math.floor(
      (enemy.max + enemy.guard + enemy.shield) * h.bossPaid,
    );
    for (const key of ["guard", "shield", "hp"] as const) {
      const loss = Math.min(enemy[key] - (key === "hp" ? 1 : 0), cleared);
      enemy[key] -= loss;
      cleared -= loss;
    }
  }
  return enemy;
}
// Hot sectors can swap the chosen target for one a tier above the zone floor.
function ambush(h: Hero, target: Enemy, random: () => number): Enemy {
  const tier = Math.min(5, minTier(h.marked, h.place) + 1);
  if (
    h.heat <= ambushHeat ||
    target.boss ||
    target.tier >= tier ||
    random() >= ambushChance
  )
    return target;
  return {
    ...encounter(threat(h.place), tier, target.name, h.heat, false),
    ambush: true,
  };
}
export function relocate(h: Hero, place: Place, now = Date.now()): Hero {
  const next = { ...(h.enemy ? combat(h, "flee", now) : h), heat: 0, place };
  next.visited = [...new Set([...h.visited, address(place)])];
  const home = !place.planet && !place.region;
  if (home) next.hp = maxHP(next);
  return record(
    next,
    "Arrived • " + address(place) + (home ? " • HP restored" : ""),
  );
}
export const coverPercent = (h: Hero) =>
  !h.enemy?.covers ? 30 : h.marked ? 25 : 6;
export function combat(
  old: Hero,
  action: Action,
  now = Date.now(),
  random = Math.random,
  report?: (impact: Impact) => void,
): Hero {
  const h = { ...old };
  const end = h.place.planet >= 5;
  if (end && h.level < 99) return old;
  if (!h.place.planet && !h.place.region) return old;
  function engage(target: Enemy) {
    const enemy = (h.enemy = ambush(h, target, random));
    h.burst = 0;
    return record(
      h,
      (enemy.ambush ? "Ambush • " : "Contact • ") +
        title(enemy) +
        (enemy.boss ? " • Boss" : ""),
    );
  }
  if (typeof action === "object") {
    if (
      h.enemy ||
      h.restUntil > now ||
      h.locks[action.target.name] > now ||
      action.target.tier < minTier(h.marked, h.place)
    )
      return old;
    return engage(action.target);
  }
  if (action === "patrol") {
    if (h.enemy || h.restUntil > now) return old;
    const target = scout(h, now, random);
    return target ? engage(target) : old;
  }
  if (!h.enemy) return old;
  const e = (h.enemy = { ...h.enemy });
  if (action === "flee") {
    const before = h.hp;
    h.hp = Math.min(
      maxHP(h),
      h.hp + Math.floor((maxHP(h) * fleePercent) / 100),
    );
    h.restUntil = now + recovery(h);
    h.locks = { ...h.locks, [e.name]: now + 10000 };
    h.enemy = null;
    h.burst = 0;
    return record(
      h,
      "Fled " +
        title(e) +
        " • +" +
        (h.hp - before) +
        " HP • recovering for " +
        recovery(h) / 1000 +
        "s",
    );
  }
  if (h.ready > now) return old;
  const perks = stats(h);
  const base = Math.round(attackPower(h, perks) * surge(h, e.boss, now));
  let damage = 0,
    hits = 1,
    extra = 0,
    label = "",
    loot = 0;
  delete e.turn;
  if (action === "cover") {
    if (e.coverWait) return old;
    const percent = coverPercent(h);
    e.coverWait = !e.covers || h.marked ? 2 : 6;
    e.covers = (e.covers ?? 0) + 1;
    h.ready = now + 700;
    const heal =
      random() < 0.65
        ? Math.min(maxHP(h) - h.hp, Math.ceil((maxHP(h) * percent) / 100))
        : 0;
    h.hp += heal;
    return record(
      h,
      heal ? "Cover • restored " + heal + " HP" : "Cover • no HP recovered",
    );
  }
  if (action === "super") {
    if (h.level < 5 || h.superAt > now) return old;
    h.superAt = now + 180000;
    label = h.spec;
    switch (h.spec) {
      case "Mercenary":
        h.hp = maxHP(h);
        h.shield = shieldCap(h.level);
        return record(h, "Mercenary • HP and shield restored");
      case "Heavy Gunner":
        h.burst = 6;
        return record(h, "Heavy Gunner • 6 empowered attacks");
      case "Tracker":
        damage = base * 9;
        break;
      case "Demolitionist":
        damage = base * 6;
        break;
      case "Gunslinger":
        hits = 5;
        damage = Math.round(base * 1.5);
        break;
      case "Slicer":
        damage = base * 4;
        extra = Math.round(50 * e.tier * (1 + boost(h, "Credits") / 100));
        loot++;
        break;
    }
    h.ready = now + 350;
  } else {
    if ((action === 1 && !h.cells) || (action === 2 && !h.ordnance)) return old;
    if (action === 1) h.cells--;
    if (action === 2) h.ordnance--;
    label = equipped(h, action)?.name ?? weapons[action];
    damage = base * [1, 2, 8][action];
    if (action === 1 && e.name.includes("Droid")) damage *= 2;
    if (h.burst && h.spec === "Heavy Gunner") {
      damage *= 3;
      h.burst--;
    }
    h.ready = now + [250, 650, 1100][action];
  }
  let crit = false;
  const beforeShield = e.shield;
  if (action === 0 && equipped(h, 0)?.training) damage = 1;
  else if (perks.Crit && random() * 100 < perks.Crit) {
    crit = true;
    damage *= 2;
    label += " • Critical";
  }
  let dealt = 0;
  for (let j = 0; j < hits && e.hp; j++) {
    let left = damage;
    for (const k of ["guard", "shield", "hp"] as const) {
      const ion = k === "shield" && action === 1 && !e.name.includes("Droid");
      const weak = k === "shield" && action === 0;
      const used = Math.min(
        e[k],
        ion
          ? left * 2
          : weak && left
            ? Math.max(1, Math.floor(left / 2))
            : left,
      );
      dealt += used;
      e[k] -= used;
      if (!(action === "super" && h.spec === "Demolitionist" && k === "guard"))
        left = Math.max(
          0,
          left - (ion ? Math.ceil(used / 2) : weak ? used * 2 : used),
        );
    }
  }
  e.coverWait = Math.max(0, (e.coverWait ?? 0) - 1);
  const level = threat(h.place);
  const factor = tierReward[e.tier];
  const paid = (e.paidTaps ?? 0) < 25;
  e.paidTaps = Math.min(25, (e.paidTaps ?? 0) + 1);
  // The finish reward grows faster than chip damage. Outlevelled sectors taper off.
  const scale = Math.min(level, h.level + 2);
  const tap = 3 + 0.55 * scale + 0.045 * scale ** 2;
  const finish = 12 + scale ** 1.93;
  let xpUnits = (paid ? tap : 0) + (e.hp === 0 ? finish : 0);
  let creditUnits =
    (5 + level * 0.32 + (e.hp === 0 ? 8 + level : 0)) *
    (e.tier > 3 ? 1 : creditRate(level));
  if (e.boss) {
    const budget =
      e.budget ?? old.enemy!.hp + old.enemy!.guard + old.enemy!.shield;
    e.budget = budget;
    const done = 1 - (e.hp + e.guard + e.shield) / budget;
    const fraction = Math.max(0, Math.min(dealt / budget, done - h.bossPaid));
    xpUnits = (finish + tap * 6) * 2 * fraction;
    creditUnits = (76 + level * 6) * fraction;
    h.bossPaid = Math.max(h.bossPaid, done);
  }
  const relevance = Math.min(1, (level + 3) / h.level);
  // Sectors a hero has outgrown teach less. Levels 1–20 keep the gentle taper,
  // and so do Death Mark heroes, whose sectors always start at a harder tier.
  const xpRelevance = h.level > 20 && !h.marked ? relevance ** 2 : relevance;
  const bonus = h.role === "Smuggler" ? 1.05 : 1;
  const dossier = (h.dossiers[e.name] ?? 0) * 0.5;
  const multiplier = (key: "XP" | "Credits") =>
    1 + (perks[key] + dossier + (h.boosts[key] > now ? 50 : 0)) / 100;
  // Keep sub-unit bonuses across attacks, including low-level dossiers.
  const rawXP =
    xpUnits * xpRelevance * factor * bonus * multiplier("XP") + h.xpCarry;
  const rawCredits =
    creditUnits * factor * bonus * multiplier("Credits") + h.creditCarry;
  const xp = Math.round(rawXP),
    creditBase = Math.round(rawCredits),
    credits = creditBase + extra;
  h.xpCarry = rawXP - xp;
  h.creditCarry = rawCredits - creditBase;
  h.xp += xp;
  h.credits += credits;
  record(
    h,
    label +
      " • " +
      dealt +
      " damage • +" +
      xp +
      " XP • +" +
      credits +
      " credits",
  );
  let returned = 0,
    heavyStrike = false;
  if (!e.hp) {
    h.wins++;
    if (!e.boss)
      record(
        h,
        "Kill bonus • +" +
          Math.round(finish * xpRelevance * factor * bonus * multiplier("XP")) +
          " XP",
      );
    const rep = reputation(h, [0, 10, 10, 10, 20, 30][e.tier]);
    if (rep) record(h, rep);
    if (end) {
      const key = address(h.place),
        before = sectorStatus(h, key);
      h.clears = { ...h.clears, [key]: Math.min(quota.wins, before.wins + 1) };
      h.elites = {
        ...h.elites,
        [key]: [
          Math.min(quota.iv, before.iv + Number(e.tier === 4)),
          Math.min(quota.v, before.v + Number(e.tier === 5)),
        ],
      };
      if (!before.cleared && sectorStatus(h, key).cleared)
        record(h, key + " cleared");
      if (random() < exclusiveChance[e.tier] * (1 + prestigeBonus(h) / 100)) {
        h.gear = [...h.gear];
        const item =
          random() < endgameShare
            ? grantEndgame(h, random)
            : grantExclusive(h, random);
        if (item)
          record(
            h,
            "Exclusive Beskar • " +
              item.name +
              (h.gear.includes(item) ? "" : " • sent to Holo-Courier"),
          );
      }
    }
    h.bossPaid = 0;
    h.prestige += h.marked ? 2 : 1;
    track(h, now, e.name);
    h.dossiers = {
      ...h.dossiers,
      [e.name]: Math.min(99, (h.dossiers[e.name] ?? 0) + 1),
    };
    if (h.day !== today(now)) {
      h.day = today(now);
      h.dailyKills = 0;
      h.claimed = false;
    }
    h.dailyKills++;
    if (h.wins % 40 === 0 || random() < 0.005) {
      h.beskar++;
      record(
        h,
        "+1 Beskar Ingot • " + (h.wins % 40 === 0 ? "milestone" : "rare drop"),
      );
    }
    h.enemy = null;
    h.burst = 0;
    const lp = nav(
      h,
      Math.round(
        (5 + level * 0.25 + (h.role === "Bounty Hunter" ? 1 : 0)) *
          factor *
          (1 + h.heat * 0.004) *
          lpRate(h),
      ),
    );
    h.lp += lp;
    track(h, now, "LP", lp);
    h.cells++;
    const heavy = e.boss || random() < 0.3;
    if (heavy) h.ordnance++;
    if (
      random() <
      (0.12 + Math.min(0.1, level * 0.001) + 0.015 * (e.tier - 1)) *
        (1 + h.heat * 0.005) *
        (h.faction === 1 ? 1.1 : 1) *
        (1 + 0.03 * h.modules[cargo]) *
        (h.crewRank >= 3 ? 1.01 : 1) *
        dropBonus(h)
    )
      loot++;
    h.heat = Math.min(100, h.heat + 10);

    h.shield = Math.min(shieldCap(h.level), h.shield + 18);
    record(
      h,
      title(e) +
        " down • +" +
        (h.marked ? 2 : 1) +
        " renown • +" +
        lp +
        " LP • +1 Special Cell" +
        (heavy ? " • +1 Heavy Ordnance" : ""),
    );
    if (h.wins === 3 && !h.inventory.includes("Sand-Filter")) {
      h.inventory = [...h.inventory, "Sand-Filter"];
      record(h, "Recovered Sand-Filter");
    }
  } else {
    const evade = perks.Evade > 0 && random() * 100 < perks.Evade;
    heavyStrike = !evade && random() < 0.12;
    returned = evade ? 0 : takeHit(h, e.power, heavyStrike);
    e.turn = { label, dealt, incoming: returned, xp, credits };
    record(
      h,
      title(e) +
        " returned fire • " +
        (heavyStrike ? "Heavy Strike • " : "") +
        "−" +
        returned +
        " HP / shield",
    );
    if (h.hp <= 0 && h.bacta && !e.revived) {
      h.bacta--;
      e.revived = true;
      h.hp = Math.round(maxHP(h) / 2);
      record(h, "Bacta Reserve • revived at " + h.hp + " HP");
    }
    if (h.hp <= 0) record(h, retreat(h, now));
  }
  for (let i = 0; i < loot; i++) {
    const tier = box(h, roll(random(), h, now));
    record(h, "+1 " + rarity[tier] + " Sealed Contraband");
  }
  report?.({
    weapon: action,
    heavyStrike,
    crit,
    doubleShield: action === 1 && beforeShield > e.shield,
    broke: beforeShield > 0 && !e.shield,
    dealt,
    incoming: returned,
  });
  levelUp(h);
  if (h.deaths > old.deaths && !h.log[0]?.startsWith("Defeated"))
    record(h, "Defeated • Retreated to Mos Eisley Spaceport • Gear retained");
  return h;
}
export function levelUp(h: Hero) {
  while (h.level < maxLevel && h.xp >= xpGoal(h.level)) {
    h.xp -= xpGoal(h.level);
    h.level++;
    h.hp = Math.min(maxHP(h), h.hp + Math.ceil(maxHP(h) * 0.18));

    record(
      h,
      "Level " +
        h.level +
        " reached" +
        (h.level === 5 ? " • Shipwright and subclasses unlocked" : ""),
    );
  }
  if (h.level >= maxLevel && h.xp) {
    const gained = addPrestige(h, h.xp);
    h.xp = 0;
    if (gained) record(h, "Prestige Rank " + h.rimRank + " reached");
  }
  return h;
}
