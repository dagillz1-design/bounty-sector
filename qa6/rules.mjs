import assert from "node:assert/strict";
import { loadout, combat, maxHP, names } from "../src/combat.ts";
import { payout, strike, event, hourMs, progress } from "../src/endgame.ts";
import { planets, ships } from "../src/world.ts";
import {
  explore,
  story,
  manage,
  claimMail,
  decode,
  buy,
} from "../src/economy.ts";
import { grant, box, stats, power, capacity } from "../src/loot.ts";
import { preset, scrap, reroll, infuse, expendable } from "../src/workbench.ts";
let seed = 4819;
Math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const hero = () => ({
  ...loadout("Enforcer"),
  role: "Enforcer",
  place: { planet: 0, region: 1, site: 0 },
  level: 1,
  hp: 105,
  xp: 0,
  lp: 0,
  credits: 0,
  marks: 0,
  beskar: 0,
  inventory: [],
  scans: {},
});
const h = hero();
for (let i = 0; i < 100000; i++) {
  const time = hourMs + i * 10;
  const before = h.raid.damage;
  const r = strike(h, time);
  if (!r) assert.equal(h.raid.damage, before);
  assert(h.raid.damage <= 60000 && h.raid.damage >= before);
}
const rewards = payout(h.raid.damage);
assert.equal(h.credits, rewards.credits);
assert.equal(h.boxes[3], rewards.purple);
assert.equal(h.boxes[4], rewards.red);
console.log("100k raid attempts", h.raid.damage, rewards, h.level);
for (const seconds of [899, 900, 3499, 3500, 3599]) {
  const x = hero(),
    start = hourMs + seconds * 1000;
  let t = start;
  while (t < 2 * hourMs && event(x, t).hp) {
    strike(x, t);
    t += 200;
  }
  console.log(
    "start seconds",
    seconds,
    "damage",
    x.raid.damage,
    "red",
    x.boxes[4],
    "purple",
    x.boxes[3],
  );
}
Object.assign(h, { level: 99, lp: 2000, inventory: [...ships, "Sand-Filter"] });
let scans = 0;
for (const [planet, p] of planets.entries())
  for (const [region, r] of p.regions.entries())
    for (const [site] of r.sites.entries()) {
      h.place = { planet, region, site };
      for (let i = 0; i < 6; i++) {
        const idx = story(h);
        for (let c = 0; c < 2; c++) {
          const copy = structuredClone(h);
          assert(explore(idx, c)(copy));
          assert(
            copy.lp > h.lp ||
              copy.credits > h.credits ||
              copy.contraband > h.contraband,
          );
          scans++;
        }
        assert(explore(idx, i % 2)(h));
      }
      assert.equal(explore(story(h), 0)(h), false);
    }
h.dossiers = Object.fromEntries(names.map((n) => [n, 99]));
assert.equal(progress(h).percent, "100.00%");
console.log(scans, "scan outcomes; completion reached");
const bag = hero();
bag.credits = 1e8;
bag.salvage = 1e6;
for (let n = 0; n < 50000; n++) {
  const rand = (k) => Math.floor(Math.random() * k),
    item = () => bag.gear[rand(bag.gear.length)];
  const g = item(),
    action = rand(11),
    protectedIds = bag.gear.filter((x) => !expendable(bag, x)).map((x) => x.id);
  if (!g || action < 2) {
    if (bag.mail.length < 40) {
      box(bag, rand(5));
      decode()(bag);
    }
  } else if (action < 5)
    manage(g.id, ["equip", "lock", "sell"][action - 2])(bag);
  else if (action === 5)
    preset(rand(3), ["load", "save", "clear"][rand(3)])(bag);
  else if (action === 6) scrap({ tier: rand(2) })(bag);
  else if (action === 7) scrap({ id: g.id })(bag);
  else if (action === 8) reroll(g.id, rand(g.perks.length))(bag);
  else if (action === 9) infuse(g.id, item().id)(bag);
  else claimMail(bag);
  assert(bag.gear.length <= capacity && bag.credits >= 0 && bag.salvage >= 0);
  const worn = bag.gear.filter((g) => g.equipped);
  assert.equal(worn.length, new Set(worn.map((g) => g.slot)).size);
  assert(protectedIds.every((id) => bag.gear.some((g) => g.id === id)));
  if (n % 250 === 0) assert.deepEqual(JSON.parse(JSON.stringify(bag)), bag);
}
console.log("50k inventory actions passed");
let m = hero();
m.wins = 4;
for (let i = 0; i < 10; i++) {
  m = combat(m, "patrol", m.ready, () => 0.5);
  assert(m.enemy.boss);
  m = combat(m, 0, m.ready, () => 0.5);
  m = combat(m, "flee", m.ready);
  m.ready += 10001;
}
console.log("10 boss hit/flee cycles", m.wins, m.xp, m.credits);
let late = hero();
late.level = 160;
grant(late, 2, 0, "A", [["Attack", 5]]).equipped = true;
grant(late, 4, 0, "B", [
  ["XP", 12],
  ["HP", 12],
]);
const calc = (x) => [
  power(x),
  stats(x).Attack,
  Math.min(8, Math.floor(Math.sqrt(power(x) / 25))),
];
console.log(
  "Power, attack %, roll bonus",
  calc(late),
  infuse(1, 2)(late),
  calc(late),
);
