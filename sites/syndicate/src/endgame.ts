import type { Hero } from "./store";
import {
  attackPower,
  baseHP,
  shieldCap,
  surge,
  maxHP,
  takeHit,
  retreat,
  names,
  levelUp,
} from "./combat.ts";
import { rank, reputation, bossHP, qualified } from "./syndicates.ts";
import { boost, today, box, equipped, rarity } from "./loot.ts";
import { planets, address, requirement, quota, sectorStatus } from "./world.ts";

export const hourMs = 3600000;
const bosses = [
  ["Krayt Dragon", "Tatooine"],
  ["Rogue AT-AT Walker", "Corellia"],
  ["Hutt Armored Gunship", "Nar Shaddaa"],
];
export function bossAt(hour: number) {
  const [name, planet] = bosses[hour % 3];
  return { name, planet };
}
// Never below the 2% share, so no hero is capped out before qualifying.
export const raidLimit = (level: number) =>
  level < 20 ? 12000 : Math.min(bossHP, level * 3000);
export function event(h: Hero, now: number) {
  const hour = Math.floor(now / hourMs);
  const { name, planet } = bossAt(hour);
  const mine = h.raid.hour === hour ? h.raid : { damage: 0, hits: 0 };
  const { damage, hits } = mine;
  const hunters = Math.min(
    bossHP - damage,
    Math.floor(((now % hourMs) * bossHP) / hourMs),
  );
  return {
    name,
    planet,
    hour,
    damage,
    hits,
    share: (100 * damage) / bossHP,
    qualified: qualified({ hour, last: 0, damage, hits }),
    limit: raidLimit(h.level),
    hunters,
    hp: bossHP - hunters - damage,
    seconds: Math.ceil((hourMs - (now % hourMs)) / 1000),
  };
}
// XP and Credits reward every attack. Beskar and Contraband wait until the
// hero qualifies, then pay everything the damage so far has earned.
export function payout(d: number, eligible = true) {
  return {
    xp: d ? Math.max(1, Math.floor(d / 100)) : 0,
    credits: d ? 20 + Math.floor(d / 25) : 0,
    beskar: eligible ? Math.floor(d / 50000) : 0,
    purple: eligible ? Math.floor(d / 25000) : 0,
    red: eligible ? Math.floor(d / 150000) : 0,
  };
}
export type RaidAction = "primary" | "heavy" | "super";
export function strike(
  h: Hero,
  now = Date.now(),
  action: RaidAction = "primary",
  random = Math.random,
) {
  if (
    h.enemy ||
    now < h.ready ||
    (action === "heavy" && !h.ordnance) ||
    (action === "super" && (h.level < 5 || h.superAt > now))
  )
    return false;
  const boss = event(h, now);
  if (
    boss.damage >= boss.limit ||
    !boss.hp ||
    now - h.raid.last < 200 ||
    boss.hour < h.raid.hour
  )
    return false;
  let scale = 1;
  if (action === "heavy") {
    scale = 7;
    h.ordnance--;
  }
  if (action === "super") {
    h.superAt = now + 180000;
    scale = {
      Tracker: 14,
      Demolitionist: 12,
      Mercenary: 5,
      "Heavy Gunner": 10,
      Gunslinger: 13,
      Slicer: 9,
    }[h.spec];
    if (h.spec === "Mercenary") {
      h.hp = maxHP(h);
      h.shield = shieldCap(h.level);
    }
  }
  h.ready = now + (action === "heavy" ? 1100 : action === "super" ? 500 : 250);
  const hit = Math.min(
    boss.hp,
    boss.limit - boss.damage,
    action === "primary" && equipped(h, 0)?.training
      ? 1
      : Math.round(attackPower(h) * surge(h, true, now)) * scale * 4,
  );
  const damage = boss.damage + hit;
  const hits = boss.hits + 1;
  if (h.raid.hour < boss.hour && qualified(h.raid))
    h.victories = [...new Set([...h.victories, h.raid.hour])].slice(-10);
  const prev = h.raid.hour === boss.hour ? h.raid : undefined;
  const joined =
    !boss.qualified && qualified({ hour: boss.hour, last: now, damage, hits });
  const a = payout(boss.damage, boss.qualified),
    b = payout(damage, boss.qualified || joined);
  const xpRaw = (b.xp - a.xp) * (1 + boost(h, "XP") / 100) + h.xpCarry;
  const crRaw =
    (b.credits - a.credits) * (1 + boost(h, "Credits") / 100) + h.creditCarry;
  const xp = Math.round(xpRaw),
    credits = Math.round(crRaw);
  h.xpCarry = xpRaw - xp;
  h.creditCarry = crRaw - credits;
  h.raid = {
    hour: boss.hour,
    damage,
    last: now,
    hits,
    xp: (prev?.xp ?? a.xp) + xp,
    credits: (prev?.credits ?? a.credits) + credits,
  };
  h.xp += xp;
  h.credits += credits;
  h.beskar += b.beskar - a.beskar;
  const loot: number[] = [];
  for (let i = a.purple; i < b.purple; i++) loot.push(box(h, 3));
  for (let i = a.red; i < b.red; i++) loot.push(box(h, 4));
  const heavy = random() < 0.12;
  const counter =
    hit === boss.hp
      ? 0
      : takeHit(
          h,
          Math.ceil(0.085 * baseHP(h.level) * (1 + h.level / 36)),
          heavy,
        );
  const lost = h.hp <= 0;
  const defeat = lost ? " • " + retreat(h, now) : "";
  levelUp(h);
  return (
    boss.name +
    " • " +
    hit +
    " damage • +" +
    xp +
    " XP • +" +
    credits +
    " Cr" +
    (joined ? " • Participation qualified" : "") +
    (b.beskar > a.beskar ? " • +" + (b.beskar - a.beskar) + " Beskar" : "") +
    loot.map((tier) => " • " + rarity[tier]).join("") +
    (counter
      ? " • " + (heavy ? "Heavy Strike " : "") + "−" + counter + " HP / shield"
      : "") +
    defeat
  );
}
export function pucks(h: Hero, now: number) {
  const active = h.puckDay === today(now);
  return [...names.slice(0, 9), "LP"].map((key, i) => ({
    key,
    goal: [15, 12, 10, 8, 10, 10, 10, 8, 10, 50][i],
    done: active ? (h.counts[key] ?? 0) : 0,
    paid: active && h.paid.includes(i),
  }));
}
export function redeem(h: Hero, i: number, now = Date.now()) {
  const p = pucks(h, now)[i];
  if (h.level < 20 || !p || p.done < p.goal || p.paid) return false;
  h.paid = [...h.paid, i];
  h.marks += 3;
  const tier = box(h, 3);
  return [
    p.key,
    "+3 Guild Marks",
    rarity[tier] + " Contraband",
    reputation(h, 25),
  ]
    .filter(Boolean)
    .join(" • ");
}
export function streak(h: Hero, now: number) {
  return h.checkDay === today(now) || h.checkDay === today(now - 86400000)
    ? h.streak
    : 0;
}
export function checkIn(h: Hero, now = Date.now()) {
  if (h.level < 20 || h.checkDay >= today(now)) return false;
  h.streak = streak(h, now) + 1;
  h.checkDay = today(now);
  const credits = (100 + boost(h, "Credits")) * Math.min(h.streak, 7);
  h.credits += credits;
  if (h.streak % 7 === 0) h.beskar++;
  return (
    "Day " +
    h.streak +
    " • +" +
    credits +
    " Cr" +
    (h.streak % 7 === 0 ? " • +1 Beskar" : "")
  );
}
export function progress(h: Hero) {
  let cleared = 0,
    sites = 0,
    zones = 0,
    total = 0,
    scans = 0,
    iv = 0,
    v = 0;
  planets.forEach((p, i) =>
    p.regions.forEach((r, j) =>
      r.sites.forEach((_, k) => {
        total++;
        if (i >= 5) {
          sites++;
          const s = sectorStatus(h, address({ planet: i, region: j, site: k }));
          if (s.cleared) cleared++;
          iv += s.cleared ? quota.iv : s.iv;
          v += s.cleared ? quota.v : s.v;
        }
        if (!requirement(h, i, j, k)) zones++;
        scans += h.scans[address({ planet: i, region: j, site: k })] ?? 0;
      }),
    ),
  );
  const levels = names.reduce((sum, key) => sum + (h.dossiers[key] ?? 0), 0);
  const categories = [
    [zones, total, "zones unlocked"],
    [levels, names.length * 99, "Dossier levels"],
    [scans, total * 6, "sector scans"],
    [
      h.rep.reduce((sum, n) => sum + rank(n) - 1, 0),
      27,
      "Syndicate rank advances",
    ],
    [h.badges.length, 4, "Triumphs claimed"],
    [cleared, sites, "Lv 99 sectors cleared"],
  ] as const;
  const fraction =
    categories.reduce((sum, [v, max]) => sum + v / max, 0) / categories.length;
  return {
    percent: (100 * fraction).toFixed(2) + "%",
    text:
      categories
        .map(([v, max, label]) => v + " / " + max + " " + label)
        .join("\n") +
      `\n\nEndgame elites: Tier IV ${iv} / ${sites * quota.iv} · Tier V ${v} / ${sites * quota.v}` +
      (h.grandfathered.length
        ? `\n${h.grandfathered.length} sectors credited from before elite quotas.`
        : "") +
      `\n\nEach category weighs equally. Each Lv 99 sector needs ${quota.wins} wins, including ${quota.iv} Tier IV and ${quota.v} Tier V kills.`,
  };
}
