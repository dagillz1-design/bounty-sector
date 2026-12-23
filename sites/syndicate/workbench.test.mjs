import assert from "node:assert/strict";
import { loadout } from "./src/combat.ts";
import { grant, power, itemPower } from "./src/loot.ts";
import { manage } from "./src/economy.ts";
import {
  cost,
  preset,
  infuse,
  infusionCost,
  scrap,
  reroll,
  matches,
} from "./src/workbench.ts";
const h = {
  ...loadout("Enforcer"),
  level: 10,
  credits: 3000,
  bikes: [0, 1],
  bike: 1,
};
for (let slot = 0; slot < 6; slot++) grant(h, slot % 2, slot).equipped = true;
preset(0, "save")(h);
h.gear.forEach((g) => (g.equipped = false));
h.spec = "Heavy Gunner";
h.bike = 0;
preset(1, "save")(h);
for (const tier of [0, 1]) {
  const locked = grant(h, tier, 0);
  locked.locked = true;
  const worn = grant(h, tier, tier);
  worn.equipped = true;
  const junk = grant(h, tier, 3);
  assert(scrap({ tier })(h));
  assert(
    !h.gear.includes(junk) && h.gear.includes(locked) && h.gear.includes(worn),
  );
  assert(!scrap({ tier })(h));
  assert(!reroll(worn.id, 0)(h));
}
assert.equal(h.salvage, 3);
assert.equal(h.credits, 3030);
assert(!manage(1, "sell")(h));
assert(!scrap({ id: 2 })(h));
preset(2, "save")(h);
for (const i of [0, 2, 1, 0]) {
  assert(preset(i, "load")(h));
  assert(matches(h, h.presets[i]));
}
assert.equal(h.bike, 1);
assert.equal(h.spec, "Mercenary");
assert.equal(h.gear.filter((g) => g.equipped).length, 6);
for (const tier of [2, 3, 4]) {
  const item = grant(h, tier, 2);
  delete item.rating;
  h.salvage = 0;
  assert(!reroll(item.id, 0)(h));
  h.salvage = 10;
  const before = structuredClone(item.perks),
    rating = itemPower(item),
    credits = h.credits;
  assert(reroll(item.id, 1)(h));
  assert.equal(h.credits, credits - 50 * tier);
  assert.equal(h.salvage, 10 - tier);
  assert.equal(cost(item).credits, 100 * tier);
  assert(!reroll(item.id, 0)(h));
  assert.notEqual(item.perks[1][0], before[1][0]);
  assert(reroll(item.id, 1)(h));
  before[1] = item.perks[1];
  assert.deepEqual(item.perks, before);
  assert.equal(itemPower(item), rating);
  const donor = grant(h, 4, 3);
  donor.rating = rating + 10;
  assert(!infuse(item.id, donor.id)(h));
  donor.slot = 2;
  donor.locked = true;
  assert(!infuse(item.id, donor.id)(h));
  donor.locked = false;
  assert(!infuse(donor.id, item.id)(h));
  manage(item.id, "equip")(h);
  const old = power(h);
  // Phase 10C: infusion charges by rarity and target Power.
  const fee = infusionCost(item, donor.rating).credits;
  h.credits = fee - 1;
  assert(!infuse(item.id, donor.id)(h));
  h.credits = fee + 5000;
  assert(infuse(item.id, donor.id)(h));
  assert.equal(h.credits, 5000);
  assert.equal(power(h), old + 10);
  assert.deepEqual(item.perks, before);
  assert.equal(item.mod.count, 2);
  assert(!h.gear.includes(donor));
}
console.log("Workbench rules passed");
