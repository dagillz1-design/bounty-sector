import { z } from "zod";
import { roles, species, type Hero, initial } from "./hero";
import { planets, requirement } from "./world";
import {
  encounter,
  threat,
  shieldCap,
  maxHP,
  specs,
  xpGoal,
  names,
} from "./combat";
import { grant, capacity, maxPlus } from "./loot";
import { crewPerks } from "./crew";
import { callsignLimit, type Account } from "./profile";
import { cosmetics } from "./cosmetics";
import { maxTier } from "./shipyard";
import { maxRep, ranks } from "./syndicates";
import { addPrestige, baseGoal, maxLevel } from "./progression";
const n = z.int().nonnegative(),
  positive = z.int().positive(),
  str = z.string().max(512),
  flag = z.boolean();
const gear = z.object({
  id: positive,
  name: str,
  slot: n.max(5),
  tier: n.max(4),
  perks: z
    .array(
      z.tuple([
        z.enum(["HP", "Attack", "Defense", "Credits", "XP", "Crit", "Evade"]),
        n.max(100),
      ]),
    )
    .max(8),
  locked: flag,
  equipped: flag,
  value: n,
  rating: n.optional(),
  mod: z.object({ index: n.max(7), count: positive }).optional(),
  training: flag.optional(),
  set: n.max(1).optional(),
  plus: n.max(maxPlus).optional(),
});
const enemy = z.object({
  name: z.enum(names),
  tier: positive.max(5),
  boss: flag,
  hp: positive,
  max: positive,
  paidTaps: n.max(25).optional(),
  ambush: flag.optional(),
  revived: flag.optional(),
  shieldMax: n.optional(),
  shield: n,
  guard: n,
  power: n,
  budget: positive.optional(),
  covers: n.optional(),
  coverWait: n.optional(),
  turn: z
    .object({ label: str, dealt: n, incoming: n, xp: n, credits: n })
    .optional(),
});
const zone = z
  .object({ planet: n, region: n, site: n })
  .refine((p) => !!planets[p.planet]?.regions[p.region]?.sites[p.site]);
const counters = z.record(str, n);
const hero = z
  .object({
    balance: z.literal([0, 1]).default(0),
    id: positive,
    role: z.enum(roles),
    species: z.enum(species),
    marked: flag,
    level: positive.max(1000000),
    xp: n,
    hp: positive,
    lp: n,
    credits: n,
    beskar: n,
    marks: n,
    inventory: z.array(str),
    unread: n,
    place: zone,
    scans: z.record(str, n.max(6)),
    visited: z.array(str),
    heat: n.max(100),
    shield: n,
    cells: n,
    ordnance: n,
    contraband: n,
    wins: n,
    superAt: n,
    ready: n,
    burst: n,
    enemy: enemy.nullable(),
    locks: counters,
    spec: z.enum([
      "Tracker",
      "Demolitionist",
      "Mercenary",
      "Heavy Gunner",
      "Gunslinger",
      "Slicer",
    ]),
    log: z.array(str).max(60),
    faction: z.int().min(-1).max(2).default(-1),
    pledgeUntil: n.default(0),
    rep: z.array(n.max(maxRep)).length(3).default([0, 0, 0]),
    rewards: z.array(n.max(14)).default([]),
    badges: z.array(n.max(3)).default([]),
    titleId: z.int().min(-1).max(3).default(-1),
    victories: z.array(n).max(10).default([]),
    lpTenths: n.max(9).default(0),
    clears: z.record(str, n.max(5)).default({}),
    // Phase 10A. Missing elites marks a save from before the elite quotas.
    elites: z.record(str, z.array(n).length(2)).optional(),
    grandfathered: z.array(str).default([]),
    restUntil: n.default(0),
    prestige: n.default(0),
    // Phase 10B. 0 marks the old XP curve, reputation scale and open level cap.
    pacing: z.literal([0, 1]).default(0),
    rimRank: n.default(0),
    rimXp: n.default(0),
    bossPaid: z.number().min(0).max(1).default(0),
    raid: z.object({
      hour: z.int().min(-1),
      damage: n.max(600000),
      last: n,
      hits: n.optional(),
      xp: n.optional(),
      credits: n.optional(),
    }),
    streak: n,
    checkDay: str,
    puckDay: str,
    counts: counters,
    paid: z.array(n.max(9)),
    salvage: n.default(0),
    scrapped: z.array(gear).max(capacity).default([]),
    presets: z
      .array(
        z
          .object({
            ids: z.array(positive.nullable()).length(6),
            bike: z.int().min(-1).max(3),
            spec: z.enum([
              ...specs.Enforcer,
              ...specs.Smuggler,
              ...specs["Bounty Hunter"],
            ]),
          })
          .nullable(),
      )
      .length(3)
      .default(() => [null, null, null]),
    gear: z.array(gear).max(capacity),
    mail: z.array(gear).max(50000),
    serial: n,
    boxes: z.array(n).length(5),
    bike: z.int().min(-1).max(3),
    bikes: z.array(n.max(3)),
    deaths: n,
    xpCarry: z.number().min(-1).max(1),
    creditCarry: z.number().min(-1).max(1),
    dossiers: z.record(str, n.max(99)),
    // Phase 10C fields default to zero, so older saves need no conversion.
    boosts: z.object({
      XP: n,
      Credits: n,
      Boss: n.default(0),
      Attack: n.default(0),
      Loot: n.default(0),
    }),
    lpSpent: n.default(0),
    modules: z
      .array(n.max(maxTier))
      .length(4)
      .default(() => [0, 0, 0, 0]),
    chips: n.default(0),
    signals: z.record(str, n.max(6)).default({}),
    bacta: n.default(0),
    cosmetics: z.array(n.max(cosmetics.length - 1)).default([]),
    honor: z.int().min(-1).default(-1),
    crest: z.int().min(-1).default(-1),
    day: str,
    dailyKills: n,
    claimed: flag,
    missions: n,
    emblem: flag,
    crewRank: n.max(crewPerks.length).default(0),
  })
  .refine((h) => {
    const equipped = h.gear.filter((g) => g.equipped),
      items = h.gear.concat(h.mail, h.scrapped);
    return (
      items.every(
        (g) => !g.mod || (g.tier >= 2 && g.mod.index < g.perks.length),
      ) &&
      h.presets.every(
        (p) =>
          !p ||
          (specs[h.role].some((s) => s === p.spec) &&
            (p.bike === -1 || h.bikes.includes(p.bike)) &&
            p.ids.every(
              (id, slot) =>
                id === null ||
                h.gear.some((g) => g.id === id && g.slot === slot),
            )),
      ) &&
      !requirement(h, h.place.planet, h.place.region, h.place.site) &&
      h.shield <= 25 &&
      (h.bike === -1 || h.bikes.includes(h.bike)) &&
      h.scrapped.every((g) => !g.equipped && !g.locked && g.tier <= 1) &&
      h.mail.every((g) => !g.equipped) &&
      (!h.enemy ||
        ((h.place.planet !== 0 || h.place.region !== 0) &&
          h.enemy.hp <= h.enemy.max &&
          (!h.enemy.budget ||
            h.enemy.budget >= h.enemy.hp + h.enemy.shield + h.enemy.guard))) &&
      h.xp < xpGoal(h.level) &&
      (!h.pacing || h.level <= maxLevel) &&
      items.every((g) => g.set === undefined || g.tier === 4) &&
      items.every((g) => !g.plus || (g.tier >= 2 && !g.training)) &&
      new Set(h.cosmetics).size === h.cosmetics.length &&
      [
        [h.honor, "title"],
        [h.crest, "emblem"],
      ].every(
        ([i, kind]) =>
          i === -1 ||
          (h.cosmetics.some((c) => c === i) &&
            cosmetics[Number(i)].kind === kind),
      ) &&
      specs[h.role].some((s) => s === h.spec) &&
      h.boxes.reduce((a, b) => a + b, 0) === h.contraband &&
      new Set(items.map((i) => i.id)).size === items.length &&
      items.every((i) => i.id <= h.serial) &&
      new Set(equipped.map((i) => i.slot)).size === equipped.length
    );
  });
const day = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/);
const account = z.object({
  callsign: z.string().trim().min(1).max(callsignLimit),
  enlistedDate: day,
  totalBattles: n,
  respectCount: n.default(0),
  streakDays: n,
  lastLoginDate: day,
  holoMail: z
    .array(
      z.object({
        id: positive,
        kind: z.enum(["system", "boss", "streak", "player"]),
        from: str,
        subject: str,
        body: z.string().max(2000),
        sent: n,
        read: flag,
        credits: n,
        beskar: n,
        claimed: flag,
      }),
    )
    .refine((list) => new Set(list.map((m) => m.id)).size === list.length),
  mailSerial: n,
  reported: z.record(str, n).default({}),
  crew: z
    .object({
      name: z.string().min(2).max(24),
      tag: z.string().regex(/^[A-Z0-9]{2,4}$/),
      motto: z.string().max(80),
      founded: day,
    })
    .nullable()
    .default(null),
});
const schema = z
  .object({
    version: z.literal([5, 6, 7]),
    state: z.object({
      heroes: z.array(hero),
      active: positive.nullable(),
      // Missing before the Holo-Net update. A damaged profile must never lock
      // a player out of their heroes, so it is enlisted again instead.
      profile: account.optional().catch(undefined),
    }),
  })
  .refine(
    ({ state: s }) =>
      s.heroes.every((h, i) => h.id === i + 1) &&
      (s.heroes.length
        ? s.heroes.some((h) => h.id === s.active)
        : s.active === null),
  );

export type Save = {
  heroes: Hero[];
  active: number | null;
  profile?: Account;
};
export function validate(raw: unknown): Save {
  const { active, heroes, profile } = schema.parse(raw).state;
  const parsed: Save = { active, heroes: heroes.map(upgrade) };
  if (profile) parsed.profile = profile;
  for (const h of parsed.heroes) if (h.spec !== "Heavy Gunner") h.burst = 0;
  const badges = [...new Set(parsed.heroes.flatMap((h) => h.badges))];
  for (const h of parsed.heroes) {
    // Heroes from before the marathon rebalance get the current curve below.
    const goal = h.balance ? baseGoal : xpGoal;
    if (!h.balance) {
      // Preserve fractional progress and injuries once for every pre-overhaul hero.
      const oldHP = h.gear
        .filter((g) => g.equipped)
        .flatMap((g) => g.perks)
        .reduce((v, [k, n]) => (k === "HP" ? v + n : v), 0);
      const prior = Math.round(
        (1 + oldHP / 100) *
          (100 + 10 * (h.level - 1)) *
          (h.role === "Enforcer" ? 1.05 : 1),
      );
      h.hp = Math.max(1, Math.round((maxHP(h) * h.hp) / prior));
      h.xp = Math.min(
        xpGoal(h.level) - 1,
        Math.floor((h.xp * xpGoal(h.level)) / (100 + 6 * (h.level - 1))),
      );
      h.shield = Math.round((h.shield / 25) * shieldCap(h.level));
      h.raid.damage = Math.min(600000, h.raid.damage * 10);
      if (h.enemy) {
        const e = h.enemy,
          m = encounter(threat(h.place), e.tier, e.name, h.heat, e.boss);
        const fraction =
          (e.hp + e.shield + e.guard) /
          (e.budget ?? e.max + e.shield + e.guard);
        let spent = Math.floor(m.budget * (1 - fraction));
        for (const k of ["guard", "shield", "hp"] as const) {
          const loss = Math.min(m[k] - (k === "hp" ? 1 : 0), spent);
          m[k] -= loss;
          spent -= loss;
        }
        h.enemy = { ...m, covers: e.covers, coverWait: e.coverWait };
      }
      h.balance = 1;
    }
    if (!h.pacing) repace(h, goal);
    h.hp = Math.min(h.hp, maxHP(h));
    h.badges = badges;
    if (!badges.includes(h.titleId)) h.titleId = -1;
  }
  return parsed;
}
// Runs once per hero. Later loads find both fields and change nothing.
function upgrade(h: z.infer<typeof hero>): Hero {
  const { hits, ...raid } = h.raid;
  let { victories, grandfathered } = h;
  if (!h.elites)
    grandfathered = Object.keys(h.clears).filter((k) => h.clears[k] === 5);
  // A finished event was earned under the old rule. A live one must qualify.
  if (
    hits === undefined &&
    raid.damage &&
    raid.hour < Math.floor(Date.now() / 3600000)
  )
    victories = [...new Set([...victories, raid.hour])].slice(-10);
  return {
    ...h,
    victories,
    grandfathered,
    elites: h.elites ?? {},
    raid: { ...raid, hits: hits ?? 0 },
  };
}
// Keeps the share of the current level, and of the current Syndicate rank.
// Anything earned past Level 99 becomes Prestige XP one for one.
function repace(h: Hero, goal: (level: number) => number) {
  const share = Math.min(1, h.xp / goal(h.level));
  if (h.level < maxLevel)
    h.xp = Math.min(xpGoal(h.level) - 1, Math.floor(share * xpGoal(h.level)));
  else {
    let earned = Math.round(share * baseGoal(h.level));
    for (let l = maxLevel; l < h.level; l++) earned += baseGoal(l);
    h.level = maxLevel;
    h.xp = 0;
    addPrestige(h, earned);
  }
  h.rep = h.rep.map((rep) => {
    const i = Math.min(9, Math.floor(rep / 100));
    if (i === 9) return maxRep;
    return Math.ceil(
      ranks[i] + ((rep % 100) / 100) * (ranks[i + 1] - ranks[i]),
    );
  });
  h.pacing = 1;
}
export function parseBackup(text: string) {
  const raw = JSON.parse(text);
  if (
    raw.pages?.some((page: unknown[]) => page.length) ||
    ![5, 6, 7].includes(raw.version)
  )
    throw Error("Unsupported export");
  return migrate(raw);
}
export function migrate(raw: { version: number; state: Save }): Save {
  if (!Number.isInteger(raw.version) || raw.version < 0 || raw.version > 7)
    throw Error("Unsupported version");
  if (raw.version < 5) {
    raw.state.heroes = raw.state.heroes.map((h) => {
      const next = { ...initial(h.role), ...h, balance: h.balance ?? 0 };
      if (raw.version < 4) {
        next.boxes = [next.contraband, 0, 0, 0, 0];
        next.unread = next.contraband;
        next.inventory = next.inventory.filter((x) => x !== "Training blaster");
        if (h.inventory?.includes("Training blaster"))
          grant(next, 0, 0, "Training Blaster", []);
      }
      return next;
    });
    raw.version = 5;
  }
  if (raw.version < 7)
    for (const h of raw.state.heroes) h.prestige = h.wins * (h.marked ? 2 : 1);
  return validate(raw);
}
