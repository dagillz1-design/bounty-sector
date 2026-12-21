import { z } from "zod";
import { roles, species, type Hero, useAccount } from "./store";
import { planets } from "./world";
import { specs, xpGoal, names } from "./combat";
import { capacity } from "./loot";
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
});
const enemy = z.object({
  name: z.enum(names),
  tier: positive.max(5),
  boss: flag,
  hp: positive,
  max: positive,
  shield: n,
  guard: n,
  power: n,
  budget: positive.optional(),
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
    log: z.array(str),
    raid: z.object({ hour: z.int().min(-1), damage: n.max(60000), last: n }),
    streak: n,
    checkDay: str,
    puckDay: str,
    counts: counters,
    paid: z.array(n.max(9)),
    salvage: n.default(0),
    presets: z
      .array(
        z
          .object({
            ids: z.array(positive.nullable()).length(6),
            bike: z.int().min(-1).max(1),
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
    mail: z.array(gear),
    serial: n,
    boxes: z.array(n).length(5),
    bike: z.int().min(-1).max(1),
    bikes: z.array(n.max(1)),
    deaths: n,
    xpCarry: z.number().min(-1).max(1),
    creditCarry: z.number().min(-1).max(1),
    dossiers: z.record(str, n.max(99)),
    boosts: z.object({ XP: n, Credits: n }),
    day: str,
    dailyKills: n,
    claimed: flag,
    missions: n,
    emblem: flag,
  })
  .refine((h) => {
    const equipped = h.gear.filter((g) => g.equipped),
      items = h.gear.concat(h.mail);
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
      h.xp < xpGoal(h.level) &&
      specs[h.role].some((s) => s === h.spec) &&
      h.boxes.reduce((a, b) => a + b, 0) === h.contraband &&
      new Set(items.map((i) => i.id)).size === items.length &&
      items.every((i) => i.id <= h.serial) &&
      new Set(equipped.map((i) => i.slot)).size === equipped.length
    );
  });
const schema = z
  .object({
    version: z.literal([5, 6]),
    state: z.object({ heroes: z.array(hero), active: positive.nullable() }),
  })
  .refine(
    ({ state: s }) =>
      s.heroes.every((h, i) => h.id === i + 1) &&
      (s.heroes.length
        ? s.heroes.some((h) => h.id === s.active)
        : s.active === null),
  );
export function backup() {
  const { heroes, active } = useAccount.getState();
  return JSON.stringify({ version: 6, state: { heroes, active } });
}
export function parseBackup(text: string): {
  heroes: Hero[];
  active: number | null;
} {
  return schema.parse(JSON.parse(text)).state;
}
export function replaceSave(state: ReturnType<typeof parseBackup>) {
  localStorage.setItem(
    "syndicate-account",
    JSON.stringify({ version: 6, state }),
  );
  useAccount.setState(state);
}
