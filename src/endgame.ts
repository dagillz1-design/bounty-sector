import type { Hero } from "./store";
import {
  attackPower,
  baseHP,
  shieldCap,
  maxHP,
  takeHit,
  retreat,
  names,
  levelUp,
} from "./combat.ts";
import { rank, reputation } from "./syndicates.ts";
import { boost, today, box, equipped } from "./loot.ts";
import { planets, address, requirement } from "./world.ts";

export const hourMs = 3600000;
const bosses = [
  ["Krayt Dragon", "Tatooine"],
  ["Rogue AT-AT Walker", "Corellia"],
  ["Hutt Armored Gunship", "Nar Shaddaa"],
];
export const bossHP = 600000;
export const raidLimit = (level: number) =>
  level < 5 ? 2500 : level < 20 ? 10000 : Math.min(bossHP, level * 3000);
export function event(h: Hero, now: number) {
  const hour = Math.floor(now / hourMs);
  const [name, planet] = bosses[hour % 3];
  const damage = h.raid.hour === hour ? h.raid.damage : 0;
  const hunters = Math.min(
    bossHP - damage,
    Math.floor(((now % hourMs) * bossHP) / hourMs),
  );
  return {
    name,
    planet,
    hour,
    damage,
    limit: raidLimit(h.level),
    hunters,
    hp: bossHP - hunters - damage,
    seconds: Math.ceil((hourMs - (now % hourMs)) / 1000),
  };
}
export function payout(d: number) {
  return {
    xp: d ? Math.max(1, Math.floor(d / 100)) : 0,
    credits: d ? 20 + Math.floor(d / 25) : 0,
    beskar: Math.floor(d / 50000),
    purple: Math.floor(d / 25000),
    red: Math.floor(d / 150000),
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
      : attackPower(h) * scale * 4,
  );
  const damage = boss.damage + hit;
  if (h.raid.damage && h.raid.hour < boss.hour)
    h.victories = [...new Set([...h.victories, h.raid.hour])].slice(-10);
  const prev = h.raid.hour === boss.hour ? h.raid : undefined;
  const a = payout(boss.damage),
    b = payout(damage);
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
    xp: (prev?.xp ?? a.xp) + xp,
    credits: (prev?.credits ?? a.credits) + credits,
  };
  h.xp += xp;
  h.credits += credits;
  h.beskar += b.beskar - a.beskar;
  for (let i = a.purple; i < b.purple; i++) box(h, 3);
  for (let i = a.red; i < b.red; i++) box(h, 4);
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
  if (lost) {
    h.ready = now + 10000;
    retreat(h);
  }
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
    (b.beskar > a.beskar ? " • +1 Beskar" : "") +
    (b.purple > a.purple ? " • Legendary" : "") +
    (b.red > a.red ? " • Triumphant" : "") +
    (counter
      ? " • " + (heavy ? "Heavy Strike " : "") + "−" + counter + " HP / shield"
      : "") +
    (lost
      ? " • Defeated • Retreated to Mos Eisley Spaceport • Heat reset • Gear retained"
      : "")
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
  box(h, 3);
  return [p.key, "+3 Guild Marks", "Legendary Contraband", reputation(h, 25)]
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
    scans = 0;
  planets.forEach((p, i) =>
    p.regions.forEach((r, j) =>
      r.sites.forEach((_, k) => {
        total++;
        if (i >= 5) {
          sites++;
          if (h.clears[address({ planet: i, region: j, site: k })] === 5)
            cleared++;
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
      "\n\nEach category weighs equally. Win five patrols per endgame sector to clear it.",
  };
}
