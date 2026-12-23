import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(s, c, next) {
    return next(
      s.startsWith(".") && !/\.\w+$/.test(s) && c.parentURL?.endsWith(".ts")
        ? s + ".ts"
        : s,
      c,
    );
  },
});
const { initial } = await import("./src/hero.ts");
const {
  combat,
  encounter,
  maxHP,
  surge,
  recovery,
  lpRate,
  creditRate,
  attackPower,
} = await import("./src/combat.ts");
const { grant, stats, itemPower, roll, maxPlus, plusPercent } =
  await import("./src/loot.ts");
const { upgrade, upgradeCost, infusionCost, infuse, scrap } =
  await import("./src/workbench.ts");
const { modules, modulePrices, install, maxTier } =
  await import("./src/shipyard.ts");
const { offers, buy, available, resetScan, explore, story, maxBacta } =
  await import("./src/economy.ts");
const { cosmetics, titleOf, crestOf, wear } =
  await import("./src/cosmetics.ts");
const { affordable } = await import("./src/wallet.ts");
const { requirement, remaining, address } = await import("./src/world.ts");
const { strike, progress } = await import("./src/endgame.ts");
const { parseBackup } = await import("./src/backup.ts");
const now = Date.now();
const at = (planet, region = 0, site = 0) => ({ planet, region, site });
const rich = {
  credits: 1e9,
  lp: 1e7,
  beskar: 1e5,
  salvage: 1e5,
  marks: 1e4,
};
const hero = (extra = {}) => ({
  ...initial("Enforcer"),
  role: "Enforcer",
  species: "Human",
  marked: false,
  id: 1,
  level: 99,
  xp: 0,
  inventory: ["Starship", "Sand-Filter"],
  ...rich,
  place: at(0),
  ...extra,
});
const load = (h) =>
  parseBackup(JSON.stringify({ version: 7, state: { heroes: [h], active: 1 } }))
    .heroes[0];
const saved = (h) => assert.deepEqual(load(h), JSON.parse(JSON.stringify(h)));

// 1. Nav-Data and Credit flow.
assert.equal(lpRate({ level: 1, place: at(0, 1) }), 0.3);
assert.equal(lpRate({ level: 60, place: at(0, 1) }), 0.3);
assert.equal(lpRate({ level: 60, place: at(0, 3) }), 1);
assert.equal(lpRate({ level: 10, place: at(1) }), 0.3);
assert.equal(lpRate({ level: 25, place: at(1) }), 1);
assert.equal(lpRate({ level: 10, place: at(1), marked: true }), 0.22);
assert.equal(lpRate({ level: 25, place: at(1), marked: true }), 1);
assert.equal(creditRate(15), 1);
assert(Math.abs(creditRate(116) - 0.8) < 1e-9);
const slay = (h, tier, boss = false, random = () => 0.5) => {
  const e = encounter(60, tier, "Rogue IG-Droid", 0, boss);
  h = { ...h, enemy: { ...e, hp: 1, shield: 0, guard: 0 } };
  return combat({ ...h, ready: 0 }, 0, now, random);
};
{
  // Spending LP never closes a sector that total Nav-Data opened.
  const h = hero({ lp: 2000, level: 60 });
  assert.equal(requirement(h, 0, 1, 11), undefined);
  assert(buy("Rare Cache")(h));
  assert.equal(h.lp, 500);
  assert.equal(requirement(h, 0, 1, 11), undefined);
  h.place = at(0, 1, 11);
  saved(h);
  assert.match(requirement({ ...h, lp: 499 }, 0, 1, 11), /2,000 LP/);
}

// 2. Gear upgrades, +1 to +10.
for (const tier of [2, 3, 4])
  for (const slot of [0, 3]) {
    const h = hero();
    const g = grant(h, tier, slot);
    g.equipped = true;
    const before = stats(h);
    let last = 0;
    for (let step = 1; step <= maxPlus; step++) {
      const price = upgradeCost(g);
      assert(price.credits > last * 1.5, "costs climb");
      last = price.credits;
      assert.equal(price.salvage, tier * step);
      assert.equal(price.beskar > 0, step >= 8);
      for (const key of [
        "credits",
        "salvage",
        ...(step >= 8 ? ["beskar"] : []),
      ]) {
        const poor = structuredClone(h);
        poor[key] = price[key] - 1;
        const copy = JSON.stringify(poor);
        assert.equal(upgrade(g.id)(poor), false);
        assert.equal(JSON.stringify(poor), copy);
      }
      const purse = [h.credits, h.salvage, h.beskar];
      assert(upgrade(g.id)(h));
      assert.deepEqual(
        [h.credits, h.salvage, h.beskar],
        [
          purse[0] - price.credits,
          purse[1] - price.salvage,
          purse[2] - price.beskar,
        ],
      );
      assert.equal(g.plus, step);
    }
    assert.equal(upgrade(g.id)(h), false);
    // Measured above the gear caps: +20% of the item's own base stats.
    const share = (itemPower(g) * maxPlus * plusPercent) / 100;
    const after = stats(h);
    for (const [key, rate] of slot
      ? [
          ["HP", 0.36],
          ["Defense", 0.2],
        ]
      : [["Attack", 0.45]])
      assert(Math.abs(after[key] - before[key] - share * rate) <= 1, key);
    saved(h);
    // Off when unequipped, kept through infusion.
    const donor = grant(h, 4, slot);
    donor.rating = itemPower(g) + 20;
    assert(infuse(g.id, donor.id)(h));
    assert.equal(g.plus, maxPlus);
    g.equipped = false;
    assert.equal(stats(h).Attack, 0);
  }
for (const tier of [0, 1]) {
  const h = hero();
  assert.equal(upgrade(grant(h, tier, 0).id)(h), false);
  h.gear[0].plus = 1;
  assert.throws(() => load(h));
}
{
  const h = hero();
  const g = grant(h, 4, 0);
  g.locked = true;
  assert.equal(upgrade(g.id)(h), false);
  g.plus = 11;
  assert.throws(() => load(h));
}
// Infusion doubles every 25 Power and rises with rarity.
for (let tier = 0; tier < 5; tier++) {
  const cost = (target) => infusionCost({ tier }, target).credits;
  assert(Math.abs(cost(125) / cost(100) - 2) < 0.02);
  if (tier) assert(cost(100) > infusionCost({ tier: tier - 1 }, 100).credits);
}

// 3. Starship modules.
assert.equal(modules.length, 4);
assert.equal(modulePrices.length, 5);
{
  const h = hero();
  for (let i = 0; i < 4; i++) {
    for (let t = 0; t < maxTier; t++) {
      const purse = [h.credits, h.lp];
      for (const key of ["credits", "lp"]) {
        const poor = structuredClone(h);
        poor[key] = modulePrices[t][key] - 1;
        assert.equal(install(i)(poor), false);
      }
      assert(install(i)(h));
      assert.deepEqual(
        [h.credits, h.lp],
        [purse[0] - modulePrices[t].credits, purse[1] - modulePrices[t].lp],
      );
    }
    assert.equal(install(i)(h), false);
  }
  assert.equal(install(4)(h), false);
  assert.deepEqual(h.modules, [5, 5, 5, 5]);
  saved(h);
  const plain = hero();
  assert(Math.abs(maxHP(h) / maxHP(plain) - 1.1) < 0.002);
  assert(Math.abs(surge(h, true, now) - 1.15) < 1e-9);
  assert.equal(surge(h, false, now), 1);
  assert.equal(recovery(plain), 15000);
  assert.equal(recovery(h), 5000);
  const enemy = encounter(60, 3, "Rogue IG-Droid", 0, false);
  const fled = combat({ ...h, place: at(4), enemy }, "flee", now);
  assert.equal(fled.restUntil, now + 5000);
  // LP and Contraband. The drop roll lands between the two chances.
  const lp = (x) => slay({ ...x, place: at(4) }, 3).lp - x.lp;
  assert(Math.abs(lp(h) / lp(plain) - 1.15) < 0.03);
  const base = 0.12 + 0.068 + 0.03;
  const drop = (x) =>
    slay({ ...x, place: at(4) }, 3, false, () => base * 1.05).contraband;
  assert.equal(drop(plain), 0);
  assert.equal(drop(h), 1);
  // World Boss damage uses the array too.
  const hit = (x) => {
    x = structuredClone(x);
    const hour = Math.floor(now / 3600000) * 3600000;
    assert(strike(x, hour + 60000));
    return x.raid.damage;
  };
  assert(hit(h) > hit(plain));
}
assert.equal(install(0)(hero({ level: 4 })), false);
assert.equal(install(0)(hero({ inventory: [] })), false);

// 4. Nav-Data Quartermaster.
const vendor = (name) => (o) => o.vendor === name;
const quartermaster = offers(hero()).filter(vendor("Nav-Data Quartermaster"));
assert.equal(quartermaster.length, 5);
for (const o of quartermaster) {
  assert.deepEqual(Object.keys(o.price), ["lp"]);
  assert(o.level >= 50);
  assert.equal(buy(o.name)(hero({ level: o.level - 1 })), false);
  assert.equal(buy(o.name)(hero({ place: at(1) })), false);
  assert(buy(o.name)(hero({ level: o.level })));
}
for (const [name, tier] of [
  ["Rare Cache", 2],
  ["Legendary Cache", 3],
  ["Beskar Cache", 4],
]) {
  const h = hero();
  assert(buy(name)(h));
  assert.equal(h.boxes[tier], 1);
  assert.equal(h.contraband, 1);
  saved(h);
}
{
  const h = hero({ place: at(0, 1, 3) });
  h.place = at(0);
  assert(buy("Sector Scan reset chip")(h));
  h.place = at(0, 1, 3);
  const key = address(h.place);
  assert.equal(resetScan(h), false, "own signals come first");
  h.scans[key] = 6;
  const before = progress(h).percent;
  assert(resetScan(h));
  assert.equal(h.chips, 0);
  assert.equal(remaining(h, h.place), 6);
  assert.equal(progress(h).percent, before);
  let gained = 0;
  for (let i = 0; i < 6; i++) {
    const lp = h.lp;
    assert(explore(story(h), 0)(h));
    gained += h.lp - lp;
    saved(h);
  }
  assert(gained < 3000, "a chip cannot pay for itself in LP");
  assert.equal(remaining(h, h.place), 0);
  assert.equal(h.scans[key], 6);
  assert.equal(explore(story(h), 0)(h), false);
  assert.equal(resetScan(h), false);
}

// 5. Fabricator.
{
  const h = hero();
  for (let i = 0; i < maxBacta; i++) assert(buy("Bacta Reserve")(h));
  assert.equal(buy("Bacta Reserve")(h), false);
  saved(h);
  // One revive per fight, then defeat as usual.
  h.place = at(4);
  h.hp = 1;
  h.shield = 0;
  h.enemy = { ...encounter(60, 3, "Rogue IG-Droid", 0, false), power: 9000 };
  const fight = combat(h, 0, now, () => 0.5);
  assert.equal(fight.deaths, 0);
  assert.equal(fight.bacta, maxBacta - 1);
  assert.equal(fight.hp, Math.round(maxHP(fight) / 2));
  saved(fight);
  const lost = combat({ ...fight, ready: 0 }, 0, now, () => 0.5);
  assert.equal(lost.deaths, 1);
  assert.equal(lost.bacta, maxBacta - 1);
  // Defeat blocks every new fight for 15 seconds, whatever the Hyperdrive tier.
  const hour = Math.floor(now / 3600000) * 3600000 + 60000;
  const beaten = combat(
    { ...fight, ready: 0, modules: [5, 0, 0, 0] },
    0,
    hour,
    () => 0.5,
  );
  assert.equal(beaten.restUntil, hour + 15000);
  assert.match(beaten.log.join(), /Defeated .* recovering for 15s/);
  beaten.place = at(4);
  const target = encounter(60, 3, "Rogue IG-Droid", 0, false);
  for (const action of ["patrol", { target }]) {
    assert.equal(combat(beaten, action, hour + 14999), beaten);
    assert(combat(beaten, action, hour + 15000, () => 0.5).enemy);
  }
  assert.equal(strike(structuredClone(beaten), hour + 14999), false);
  assert(strike(structuredClone(beaten), hour + 15000));
  saved({ ...beaten, place: at(0) });
  // Losing to a World Boss starts the same wait.
  const raider = hero({ hp: 1, shield: 0, level: 20 });
  assert.match(
    strike(raider, hour, "primary", () => 0.5),
    /recovering for 15s/,
  );
  assert.equal(raider.deaths, 1);
  raider.place = at(4);
  assert.equal(combat(raider, "patrol", hour + 14999), raider);
  assert(combat(raider, "patrol", hour + 15000, () => 0.5).enemy);
}
for (const [name, key, length] of [
  ["Boss Hunter stim", "Boss", 15],
  ["Kyber Overcharge", "Attack", 30],
  ["Contraband Magnet", "Loot", 30],
]) {
  const h = hero();
  assert(buy(name)(h) && buy(name)(h));
  const left = h.boosts[key] - Date.now();
  assert(Math.abs(left - 2 * length * 60000) < 2000, name);
  saved(h);
  const over = h.boosts[key] + 1;
  if (key === "Attack") {
    assert.equal(surge(h, false, now), 1.15);
    assert.equal(surge(h, false, over), 1);
  }
  if (key === "Boss") {
    assert.equal(surge(h, true, now), 1.25);
    assert.equal(surge(h, false, now), 1);
  }
  if (key === "Loot") {
    h.place = at(5);
    assert.equal(roll(0.045, h, now), 4);
    assert.equal(roll(0.045, h, over), 3);
  }
}
for (const [i, name] of [
  "Primary Weapon",
  "Special Weapon",
  "Heavy Weapon",
  "Armor",
  "Helmet",
  "Cloak/Utility",
].entries()) {
  const schematic = name + " schematic";
  assert.equal(buy(schematic)(hero({ level: 59 })), false);
  const h = hero({ level: 60 });
  assert(buy(schematic)(h));
  assert.equal(h.gear[0].slot, i);
  assert.equal(h.gear[0].tier, 4);
  assert.equal(h.gear[0].perks.length, 8);
  // Forged gear cannot be turned back into a profit.
  const purse = h.credits + 0;
  assert(scrap({ id: h.gear[0].id })(h));
  assert(h.credits - purse < 1000);
}

// 6. Titles and emblems.
const combatStats = (h) => [stats(h), maxHP(h), attackPower(h)];
{
  const h = hero({ titleId: 0, badges: [0], emblem: true });
  const plain = combatStats(h);
  assert.equal(crestOf(h), "☀");
  cosmetics.forEach(({ name, price, kind, glyph }, i) => {
    assert(price.credits >= 5e5 && price.credits <= 5e6);
    assert(price.beskar >= 50 && price.beskar <= 250);
    const purse = [h.credits, h.beskar];
    assert.equal(wear(i)(h), false, "not owned yet");
    assert(buy(name)(h));
    assert.equal(buy(name)(h), false);
    assert.deepEqual(
      [h.credits, h.beskar],
      [purse[0] - price.credits, purse[1] - price.beskar],
    );
    assert.equal(kind === "title" ? titleOf(h) : crestOf(h), glyph ?? name);
  });
  assert.deepEqual(combatStats(h), plain);
  saved(h);
  assert(wear(h.honor)(h));
  assert.equal(titleOf(h), "Rim Reaper");
  assert(wear(h.crest)(h));
  assert.equal(crestOf(h), "☀");
  saved(h);
  assert.throws(() => load({ ...hero(), honor: 0 }), "unowned title");
  assert.throws(() => load({ ...hero(), cosmetics: [4], honor: 4 }));
}
// Every offer: exact price, and nothing changes when one coin short.
for (const o of offers(hero({ inventory: [] }))) {
  const h = hero({ inventory: [] });
  assert(available(h, o), o.name);
  for (const [key, amount] of Object.entries(o.price)) {
    const poor = hero({ inventory: [], [key]: amount - 1 });
    const copy = JSON.stringify(poor);
    assert.equal(buy(o.name)(poor), false, o.name);
    assert.equal(JSON.stringify(poor), copy);
  }
  const exact = hero({
    credits: 0,
    lp: 0,
    beskar: 0,
    salvage: 0,
    marks: 0,
    inventory: [],
    ...o.price,
  });
  assert(affordable(exact, o.price));
  assert(buy(o.name)(exact), o.name);
  for (const key of Object.keys(o.price)) assert.equal(exact[key], 0);
  saved(exact);
}

// 7. A save from before Phase 10C keeps everything and gains empty fields.
{
  const h = hero({ level: 40, lp: 2500, place: at(0, 1, 11) });
  grant(h, 3, 0).equipped = true;
  const old = structuredClone(h);
  for (const key of [
    "lpSpent",
    "modules",
    "chips",
    "signals",
    "bacta",
    "cosmetics",
    "honor",
    "crest",
  ])
    delete old[key];
  old.boosts = { XP: 5, Credits: 6 };
  h.boosts = { XP: 5, Credits: 6, Boss: 0, Attack: 0, Loot: 0 };
  assert.deepEqual(load(old), JSON.parse(JSON.stringify(h)));
}
console.log("Phase 10C checks passed.");
