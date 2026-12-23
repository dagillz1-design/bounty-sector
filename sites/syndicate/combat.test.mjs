import assert from "node:assert/strict";
import { combat, loadout, scout, specs, xpGoal } from "./src/combat.ts";
const hero = {
  ...loadout("Smuggler"),
  role: "Smuggler",
  place: { planet: 0, region: 1, site: 0 },
  level: 1,
  xp: 0,
  credits: 0,
  lp: 0,
  hp: 100,
  inventory: [],
};
const act = (h, a, t = 1000, r = 0.6) => combat(h, a, t, () => r);
const start = act(hero, "patrol");
const primary = act(start, 0);
assert.equal(primary.enemy.hp, 50);
assert.equal(act(primary, 0, 1249), primary);
assert.equal(act(primary, 0, 1250).enemy.hp, 40);
const heavy = act(start, 2);
assert(heavy.xp > primary.xp);
assert(heavy.credits > primary.credits);
assert.equal(heavy.heat, 10);
assert.equal(heavy.ordnance, 1);
assert.equal(act({ ...start, cells: 0 }, 1).cells, 0);
assert.equal(
  act({ ...start, enemy: { ...start.enemy, name: "Rogue IG-Droid" } }, 1).enemy
    .hp,
  20,
);
const fled = act({ ...start, hp: 3 }, "flee");
// Phase 10A: Flee restores 25% and blocks the next patrol for 15 seconds.
assert.equal(fled.hp, 28);
assert.equal(act(fled, "patrol", 15999), fled);
assert.equal(act(fled, { target: start.enemy }, 15999), fled);
assert(act(fled, "patrol", 16000).enemy);
const look = (t) => scout(fled, t, () => 0.6).name;
assert.notEqual(look(10999), start.enemy.name);
assert.equal(look(11000), start.enemy.name);
assert.equal(act({ ...start, hp: 3 }, "cover").hp, 33);
const boss = act({ ...hero, wins: 4 }, "patrol");
assert(act(boss, 2).xp > act(boss, 0).xp);
const hot = act({ ...hero, heat: 100 }, "patrol");
assert.equal(hot.enemy.tier, 2);
const loot = act(
  { ...hot, enemy: { ...hot.enemy, hp: 1, shield: 0 } },
  0,
  1000,
  0.1,
);
assert(loot.lp > heavy.lp && loot.contraband === 1);
for (const [role, choices] of Object.entries(specs)) {
  for (const spec of choices) {
    const used = act({ ...boss, role, spec, level: 5 }, "super");
    assert.equal(used.superAt, 181000);
    assert.equal(act(used, "super", 180999), used);
    if (spec === "Slicer") assert.equal(used.contraband, 1);
    if (spec === "Heavy Gunner") assert.equal(used.burst, 6);
    if (spec === "Demolitionist") {
      assert.equal(used.enemy.guard, 0);
      assert.equal(used.enemy.hp, boss.enemy.max - 58);
    }
  }
}
assert.equal(xpGoal(1), 310);
assert.equal(xpGoal(99), 26539673);
const covered = act({ ...start, hp: 10 }, "cover");
assert.equal(act(covered, "cover", 2000), covered);
const next = act(act(covered, 0, 2000), 0, 2250);
assert.equal(next.enemy.coverWait, 0);
assert(act(next, "cover", 2500).hp > next.hp);
const near = act(
  { ...start, level: 4, xp: xpGoal(4) - 1, hp: 20, shield: 0 },
  0,
);
assert.equal(near.level, 5);
assert(!near.inventory.includes("Starship") && near.hp < 140);
assert.equal(near.xp, 3);
const end = act(
  { ...hero, level: 99, hp: 1080, place: { planet: 0, region: 3, site: 0 } },
  "patrol",
);
assert(end.enemy.hp > 1400 && end.enemy.power > 30);
assert.equal(act({ ...start, level: 99 }, 0).enemy, null);
const defeat = act({ ...start, hp: 1, shield: 0, heat: 100 }, 0);
assert.equal(defeat.heat, 0);
assert.equal(defeat.hp, 100);
assert.deepEqual(defeat.place, { planet: 0, region: 0, site: 0 });
assert.match(defeat.log[0], /Retreated/);
assert.equal(
  act({ ...boss, enemy: { ...boss.enemy, budget: undefined } }, 0).enemy.hp,
  boss.enemy.hp,
);
console.log("Combat rules passed");
