import assert from "node:assert/strict";
import { loadout, combat, maxHP } from "../src/combat.ts";
import { grant, box } from "../src/loot.ts";
import { decode, claimMail } from "../src/economy.ts";
import { scrap, undoScrap, reroll, infuse } from "../src/workbench.ts";
import { strike, hourMs } from "../src/endgame.ts";
const hero = () => ({
  ...loadout("Smuggler"),
  role: "Smuggler",
  place: { planet: 0, region: 1, site: 0 },
  inventory: [],
  level: 1,
  xp: 0,
  hp: 100,
  credits: 0,
  lp: 0,
  beskar: 0,
});
const a = hero();
for (let i = 0; i < 100; i++) box(a, i % 5);
decode()(a);
assert.equal(a.gear.length, 36);
assert.equal(a.contraband, 64);
decode()(a);
assert.equal(a.mail.length, 36);
assert.equal(a.contraband, 28);
const b = hero();
for (let i = 0; i < 3; i++) grant(b, 0, 1);
const old = structuredClone(b.gear);
assert(scrap({ tier: 0 })(b));
b.credits--;
assert(!undoScrap(b));
b.credits++;
assert(undoScrap(b));
assert(!undoScrap(b));
assert.deepEqual(b.gear, old);
assert.equal(b.credits + b.salvage, 0);
assert(scrap({ tier: 0 })(b));
for (let i = 0; i < 36; i++) grant(b, 1, 3);
undoScrap(b);
assert.deepEqual(b.mail, old);
assert.equal(b.gear.length, 36);
const c = hero();
const locked = grant(c, 2, 0);
locked.locked = true;
c.credits = c.salvage = 1000;
const donor = grant(c, 4, 0);
assert(!infuse(locked.id, donor.id)(c));
assert(!reroll(locked.id, 0)(c));
const d = hero();
for (let t = hourMs; t < 2 * hourMs; t += 200) strike(d, t);
assert.deepEqual(
  [d.level, d.raid.damage, d.boxes[3], d.boxes[4], d.beskar],
  // Phase 10A raised the low-level cap to the 2% participation share.
  [1, 12000, 0, 0, 0],
);
let e = { ...hero(), wins: 4, marked: true };
let n = 0;
while (e.wins === 4 && n < 50) {
  const t = ++n * 16000;
  e = combat(e, "patrol", t, () => 0.5);
  const before = e.bossPaid;
  e = combat(e, 0, t, () => 0.5);
  if (e.enemy) {
    assert(e.bossPaid > before);
    e = combat(e, "flee", t);
  }
}
assert.equal(e.wins, 5);
assert.equal(e.bossPaid, 0);
assert.equal(e.prestige, 2);
assert(e.credits <= 253);
const f = combat(hero(), "patrol", 1000, () => 0.5);
f.enemy.name = "Imperial Scout";
f.enemy.shield = 4;
const ion = combat(f, 1, 1000, () => 0.5);
assert.equal(ion.enemy.hp, f.enemy.hp - 18);
console.log(
  "Decode bounds, undo, locks, raid cap, boss retreat, prestige and shield overflow passed",
);
