import assert from "node:assert/strict";
import {
  buy,
  decode,
  claimMail,
  manage,
  mission,
  explore,
  story,
  daily,
  offers,
} from "./src/economy.ts";
import { combat, loadout, maxHP } from "./src/combat.ts";
import { requirement, ships } from "./src/world.ts";
import {
  power,
  rolls,
  box,
  stats,
  grant,
  capacity,
  today,
} from "./src/loot.ts";
function hero() {
  return {
    ...loadout("Enforcer"),
    role: "Enforcer",
    xp: 0,
    hp: 105,
    level: 1,
    lp: 0,
    credits: 0,
    beskar: 0,
    marks: 0,
    inventory: [],
    scans: {},
    place: { planet: 0, region: 1, site: 0 },
  };
}
const h = hero();
assert.equal(buy("Training Blaster")(h), false);
h.credits = 10000;
assert.equal(buy(ships[1])(h), false);
h.level = 5;
for (let i = 1; i <= 4; i++) {
  assert(requirement(h, i));
  assert(buy(ships[i])(h));
  assert(!requirement(h, i));
  assert(!buy(ships[i])(h));
}
for (let i = 0; i < 5; i++) box(h, i);
assert(decode(1)(h));
assert.equal(h.contraband, 4);
assert(decode()(h));
assert(!decode()(h));
for (const g of h.gear) assert.equal(g.perks.length, rolls[g.tier]);
assert(buy("Training Blaster")(h));
const id = h.serial;
assert(manage(id, "equip")(h));
assert(!manage(id, "sell")(h));
const fight = combat(h, "patrol", 0, () => 0.6);
assert.equal(combat(fight, 0, 0, () => 0.6).enemy.hp, fight.enemy.hp - 1);
manage(id, "lock")(h);
manage(id, "equip")(h);
assert(!manage(id, "sell")(h));
manage(id, "lock")(h);
assert(manage(id, "sell")(h));
const before = power(h);
buy("Enforcer Armor")(h);
manage(h.serial, "equip")(h);
assert(power(h) > before && maxHP(h) > 126);
h.beskar = 10;
buy("Viper Swoop")(h);
h.bike = 1;
assert.equal(stats(h).XP, 15);
assert.equal(stats(h).Defense, 2);
assert(buy("XP stim")(h));
assert(h.boosts.XP > Date.now());
h.wins = 5;
assert(mission(h));
assert(!mission(h));
assert.equal(h.marks, 2);
assert(claimMail(h));
while (h.gear.length < capacity) grant(h, 0);
box(h, 4);
assert(decode()(h));
assert.equal(h.mail.length, 1);
assert(!claimMail(h));
manage(h.gear[0].id, "sell")(h);
assert(claimMail(h));
h.level = 20;
h.dailyKills = 5;
h.day = today(Date.now());
assert(daily(h));
assert(!daily(h));
for (const choice of [0, 1]) {
  const fresh = hero();
  for (let i = 0; i < 6; i++) {
    const reward = explore(story(fresh), choice);
    assert(reward(fresh));
    assert(!reward(fresh));
  }
  assert(!explore(story(fresh), choice)(fresh));
  assert(fresh.lp && fresh.credits && fresh.contraband);
}
let runner = hero();
for (let i = 0; i < 100; i++) {
  runner = combat(runner, "patrol", runner.ready, () => 0.6);
  runner.enemy.hp = 1;
  runner.enemy.guard = 0;
  runner.enemy.shield = 0;
  runner = combat(runner, 0, runner.ready, () => 0.6);
}
assert.equal(runner.dossiers["Gamorrean Guard"], 99);
assert.equal(runner.beskar, 2);
for (const o of offers(h)) assert(Object.values(o.price).every((n) => n > 0));
console.log("Economy rules passed");
