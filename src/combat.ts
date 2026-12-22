import {
  kit,
  boost,
  nav,
  stats,
  equipped,
  roll,
  box,
  rarity,
  today,
  track,
} from "./loot.ts";
import { address } from "./world.ts";
import { reputation } from "./syndicates.ts";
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
  weapon: 0 | 1 | 2 | "super";
  crit: boolean;
  doubleShield: boolean;
  broke: boolean;
  dealt: number;
  incoming: number;
};
export type Enemy = {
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
    shield: 25,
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
export const xpGoal = (level: number) => 100 + 6 * (level - 1);

// Fixed threat bands preserve the advantage of returning to earlier zones.
export function threat({ planet, region, site }: Hero["place"]) {
  if (planet >= 5) return (planet === 5 ? 99 : 108) + site * 4;
  if (planet) return [0, 5, 6, 9, 14][planet];
  if (region === 1) return [1, 1, 1, 1, 1, 4, 6, 7, 8, 11, 16, 23][site];
  return [1, 1, 2, 99, 105][region];
}
export const maxHP = (h: Hero) =>
  Math.round(
    (1 + stats(h).HP / 100) *
      (100 + 10 * (h.level - 1)) *
      (h.role === "Enforcer" ? 1.05 : 1),
  );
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
export function record(h: Hero, message: string) {
  h.log = [message, ...h.log].slice(0, 60);
  return h;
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
  if (typeof action === "object") {
    if (h.enemy || h.locks[action.target.name] > now) return old;
    h.enemy = action.target;
    h.burst = 0;
    return record(h, "Contact • " + title(h.enemy));
  }
  if (action === "patrol") {
    if (h.enemy) return old;
    const pool = pools[h.place.planet]
      .map((i) => names[i])
      .filter((n) => !(h.locks[n] > now));
    if (!pool.length) return old;
    const name = pool[Math.floor(random() * pool.length)];
    const tier = end
      ? Math.min(5, 3 + Math.floor(random() * 3 + h.heat / 100))
      : random() < 0.1 + 0.008 * h.heat
        ? 2 + Math.floor(random() * 4)
        : 1;
    const boss = h.wins % 5 === 4;
    const level = threat(h.place);
    const starter = h.place.region === 1 && h.place.site < 5;
    const shots = starter ? 4 + h.place.site * 0.55 : 7;
    const attack = 10 + 2 * (level - 1);
    const max = Math.round(
      attack *
        (boss ? 21 + 4 * (tier - 1) : shots + [0, 0, 3, 7, 11, 15][tier]),
    );
    const shield =
      boss || random() < 0.2 ? Math.round(attack * (1 + 0.4 * (tier - 1))) : 0;
    const guard = boss ? 2 * attack : 0;
    const power = Math.round(
      (90 + level * 10) *
        (boss ? 0.026 : 0.036) *
        (1 +
          (h.marked ? 0.06 : 0.08) * (tier - 1) +
          h.heat * (h.marked ? 0.001 : 0.002)),
    );
    h.enemy = {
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
    };
    // Preserve the fraction already cleared on this fifth kill, even after
    // changing sector or tier. Only the remaining fraction pays out.
    if (boss && h.bossPaid > 0) {
      let cleared = Math.floor((max + guard + shield) * h.bossPaid);
      for (const key of ["guard", "shield", "hp"] as const) {
        const loss = Math.min(h.enemy[key] - (key === "hp" ? 1 : 0), cleared);
        h.enemy[key] -= loss;
        cleared -= loss;
      }
    }
    h.burst = 0;
    return record(h, "Contact • " + title(h.enemy) + (boss ? " • Boss" : ""));
  }
  if (!h.enemy) return old;
  const e = (h.enemy = { ...h.enemy });
  if (action === "flee") {
    h.hp = maxHP(h);
    h.locks = { ...h.locks, [e.name]: now + 10000 };
    h.enemy = null;
    h.burst = 0;
    return record(h, "Fled " + title(e) + " • HP restored • blocked for 10s");
  }
  if (h.ready > now) return old;
  const perks = stats(h);
  const base = Math.round(
    (1 + perks.Attack / 100) *
      (10 + 2 * (h.level - 1)) *
      (h.role === "Bounty Hunter" ? 1.05 : 1),
  );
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
        h.shield = 25;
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
    damage = base * [1, 2, 6][action];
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
      const used = Math.min(e[k], ion ? left * 2 : left);
      dealt += used;
      e[k] -= used;
      if (!(action === "super" && h.spec === "Demolitionist" && k === "guard"))
        left -= ion ? Math.ceil(used / 2) : used;
    }
  }
  e.coverWait = Math.max(0, (e.coverWait ?? 0) - 1);
  const factor =
    (1 + 0.25 * (e.tier - 1)) * (1 + 0.025 * (threat(h.place) - 1));
  let units = 10;
  if (e.boss) {
    const budget =
      e.budget ?? old.enemy!.hp + old.enemy!.guard + old.enemy!.shield;
    e.budget = budget;
    const done = 1 - (e.hp + e.guard + e.shield) / budget;
    units = 120 * Math.max(0, Math.min(dealt / budget, done - h.bossPaid));
    h.bossPaid = Math.max(h.bossPaid, done);
  }
  const bonus = h.role === "Smuggler" ? 1.05 : 1;
  const dossier = (h.dossiers[e.name] ?? 0) * 0.5;
  const multiplier = (key: "XP" | "Credits") =>
    1 + (perks[key] + dossier + (h.boosts[key] > now ? 50 : 0)) / 100;
  // Keep sub-unit bonuses across attacks, including low-level dossiers.
  const rawXP = units * factor * bonus * multiplier("XP") + h.xpCarry;
  const rawCredits =
    units * 2 * factor * bonus * multiplier("Credits") + h.creditCarry;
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
  let returned = 0;
  if (!e.hp) {
    h.wins++;
    const rep = reputation(h, 10);
    if (rep) record(h, rep);
    if (end) {
      const key = address(h.place),
        count = h.clears[key] ?? 0;
      if (count < 5) {
        h.clears = { ...h.clears, [key]: count + 1 };
        if (count === 4) record(h, key + " cleared");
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
    if (h.wins % 10 === 0 || random() < 0.015) {
      h.beskar++;
      record(
        h,
        "+1 Beskar Ingot • " + (h.wins % 10 === 0 ? "milestone" : "rare drop"),
      );
    }
    h.enemy = null;
    h.burst = 0;
    const lp = nav(
      h,
      e.tier *
        (5 + Math.floor(h.heat / 10) + (h.role === "Bounty Hunter" ? 1 : 0)),
    );
    h.lp += lp;
    track(h, now, "LP", lp);
    h.cells++;
    const heavy = e.boss || random() < 0.3;
    if (heavy) h.ordnance++;
    if (random() < (0.08 + h.heat * 0.005) * (h.faction === 1 ? 1.1 : 1))
      loot++;
    h.heat = Math.min(100, h.heat + 10);
    h.hp = Math.min(maxHP(h), h.hp + Math.ceil(maxHP(h) * 0.14));
    h.shield = Math.min(25, h.shield + 12);
    record(
      h,
      title(e) +
        " down • +" +
        (h.marked ? 2 : 1) +
        " prestige • +" +
        lp +
        " LP • +1 Special Cell" +
        (heavy ? " • +1 Heavy Ordnance" : ""),
    );
    if (h.wins === 3 && !h.inventory.includes("Sand-Filter")) {
      h.inventory = [...h.inventory, "Sand-Filter"];
      record(h, "Recovered Sand-Filter");
    }
  } else {
    const incoming =
      perks.Evade && random() * 100 < perks.Evade
        ? 0
        : Math.ceil(
            (1 - perks.Defense / 100) *
              (e.power + (e.guard ? 1 : 0)) *
              (h.marked ? 3 : 1) *
              (h.role === "Enforcer" ? 0.95 : 1),
          );
    returned = incoming;
    e.turn = { label, dealt, incoming, xp, credits };
    h.hp -= Math.max(0, incoming - h.shield);
    h.shield = Math.max(0, h.shield - incoming);
    if (h.hp <= 0) {
      h.deaths++;
      h.enemy = null;
      h.hp = maxHP(h);
      h.shield = 25;
      h.burst = 0;
      h.heat = Math.max(0, h.heat - 35);
      record(h, "Defeated • recovered at sector perimeter");
    } else
      record(h, title(e) + " returned fire • −" + incoming + " HP / shield");
  }
  for (let i = 0; i < loot; i++) {
    const tier = roll(random(), end, h.badges.includes(2));
    box(h, tier);
    record(h, "+1 " + rarity[tier] + " Sealed Contraband");
  }
  report?.({
    weapon: action,
    crit,
    doubleShield: action === 1 && beforeShield > e.shield,
    broke: beforeShield > 0 && !e.shield,
    dealt,
    incoming: returned,
  });
  return levelUp(h);
}
export function levelUp(h: Hero) {
  while (h.xp >= xpGoal(h.level)) {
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
  return h;
}
