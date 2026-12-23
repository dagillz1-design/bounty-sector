import assert from "node:assert/strict";
import {
  loadout,
  combat,
  encounter,
  threat,
  shieldCap,
  mitigate,
  xpGoal,
  maxHP,
  attackPower,
  spawnTier,
} from "./src/combat.ts";
import { grant, stats, traits, rolls } from "./src/loot.ts";
let seed = 4138;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function build(level, place, tier, amount) {
  const h = {
    ...loadout("Smuggler"),
    place,
    level,
    role: "Smuggler",
    xp: 0,
    lp: 0,
    inventory: [],
    marks: 0,
    credits: 0,
    beskar: 0,
    unread: 0,
    marked: false,
  };
  for (let i = 0; i < 6 && amount; i++) {
    const perks = Array.from({ length: rolls[tier] }, (_, j) => [
      traits[(i * rolls[tier] + j) % 7],
      amount,
    ]);
    grant(h, tier, i, "", perks).equipped = true;
  }
  h.hp = maxHP(h);
  h.shield = shieldCap(level);
  return h;
}
const samples = [
  [1, { planet: 0, region: 1, site: 0 }, 0, 0],
  [10, { planet: 0, region: 1, site: 8 }, 2, 7],
  [25, { planet: 1, region: 0, site: 2 }, 2, 9],
  [50, { planet: 3, region: 0, site: 0 }, 3, 12],
  [99, { planet: 5, region: 0, site: 0 }, 4, 16],
];
function duel(hero, tier, heat = 0) {
  let h = {
    ...hero,
    heat,
    enemy: encounter(threat(hero.place), tier, "Tusken Raider", heat, false),
  };
  let taps = 0,
    time = 0,
    used = false;
  while (h.enemy && taps < 100) {
    const a =
      h.enemy.shield || (tier >= 3 && taps < (h.level === 1 ? 4 : 2))
        ? 1
        : tier >= 3 && !used
          ? 2
          : 0;
    if (a === 2) used = true;
    time = h.ready;
    h = combat(h, a, time, random);
    taps++;
  }
  return [
    taps,
    h.deaths ? 100 : 100 * (1 - h.hp / hero.hp),
    h.deaths,
    time,
    h.xp,
  ];
}
for (const sample of samples) {
  const h = build(...sample);
  console.log(
    h.level,
    h.hp,
    attackPower(h),
    stats(h).Defense,
    stats(h).Crit,
    stats(h).Evade,
  );
  for (let tier = 1; tier <= 5; tier++) {
    const rows = Array.from({ length: 300 }, () => duel(h, tier));
    const mean = (i) => rows.reduce((n, r) => n + r[i], 0) / rows.length;
    if (tier === 1) {
      assert(mean(1) >= 10 && mean(1) <= 20);
      assert(mean(3) >= 750 && mean(3) <= 1600);
    }
    if (tier === 2 || tier === 3) {
      assert(Math.round(mean(1)) >= 30 && Math.round(mean(1)) <= 50);
      assert(mean(3) > 1500 && mean(3) < 4500);
    }
    if (tier > 3) assert(mean(2) > 0.35);
    console.log(
      tier,
      mean(0).toFixed(1),
      Math.round(mean(1)),
      Math.round(mean(2) * 100),
      Math.round(mean(3)),
      Math.round(mean(4)),
    );
  }
}
import { takeHit, tierHP, tierAttack, tierReward } from "./src/combat.ts";
assert.deepEqual(
  samples.map(([l]) => xpGoal(l)),
  [310, 43735, 437695, 5340361, 26539673],
);
assert.equal(mitigate(100, 1000), 20);
assert.equal(mitigate(100, 50), 59);
assert.deepEqual(tierReward.slice(1), [1, 1.55, 2.4, 3.8, 6]);
const mob = (t = 1, name = "Tusken Raider") => encounter(1, t, name, 0, false);
for (let t = 1; t <= 5; t++) {
  const m = mob(t);
  assert.equal(m.max, Math.round(mob().max * tierHP[t]));
  assert.ok(Math.abs(m.power - mob().power * tierAttack[t]) < 1.5);
  assert.equal(m.shield > 0, t > 1);
}
for (const n of ["Imperial Scout", "Death Trooper", "Rogue IG-Droid"])
  assert(mob(1, n).shield > 0);
const hero = build(...samples[0]);
assert.equal(takeHit({ ...hero, marked: true }, 10, true), 45);
const shot = (h, a = 0) => combat(h, a, h.ready, () => 0.5);
const shielded = { ...hero, enemy: mob(2) };
assert.equal(shot(shielded).enemy.shield, 5);
assert.equal(shot(shielded, 1).enemy.hp, shielded.enemy.max - 15);
let farm = {
  ...hero,
  enemy: { ...mob(), max: 27, hp: 27, budget: 27, power: 1 },
};
grant(farm, 0, 0, "Training Blaster", []).equipped = true;
for (let i = 0; i < 25; i++) farm = shot(farm);
assert.equal(farm.enemy.hp, 2);
const capped = shot(farm);
assert.equal(capped.xp, farm.xp);
assert.ok(capped.credits > farm.credits);
const finish = shot(capped);
assert.ok(finish.xp > capped.xp + 10);
assert.equal(finish.enemy, null);
for (let i = 0; i < 1000; i++)
  assert(spawnTier(false, 100, i / 1000) >= spawnTier(false, 0, i / 1000));

// Test that a prepared endgame build can win the same fight that wipes
// the low-ammo benchmark. Do not assume crits, evades or guaranteed healing.
const endHero = build(...samples[4]);
let prepared = {
  ...endHero,
  role: "Enforcer",
  spec: "Heavy Gunner",
  ordnance: 4,
  enemy: encounter(99, 5, "Shadow Droid", 0, false),
};
prepared = shot(prepared, "super");
for (let i = 0; i < 4 && prepared.enemy; i++) prepared = shot(prepared, 2);
assert.equal(prepared.wins, 1);
assert.equal(prepared.deaths, 0);
