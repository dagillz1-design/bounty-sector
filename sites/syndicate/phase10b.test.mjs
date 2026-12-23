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
const { combat, encounter, maxHP, attackPower } =
  await import("./src/combat.ts");
const {
  gates,
  rarityCap,
  baseGoal,
  xpGoal,
  prestigeGoal,
  prestigeBonus,
  prestigeCap,
  addPrestige,
  nextGoal,
} = await import("./src/progression.ts");
const { box, roll, redChance, stats, sets, grant, grantExclusive, setCount } =
  await import("./src/loot.ts");
const { buy, decode, explore, story, mission, offers } =
  await import("./src/economy.ts");
const { redeem, strike, event, pucks } = await import("./src/endgame.ts");
const { ranks, maxRep, rank, reputation, redeemStock } =
  await import("./src/syndicates.ts");
const { parseBackup } = await import("./src/backup.ts");
const { track } = await import("./src/loot.ts");
const now = Date.UTC(2026, 11, 1);
const at = (planet, region = 0, site = 0) => ({ planet, region, site });
const hero = (extra = {}) => ({
  ...initial("Enforcer"),
  role: "Enforcer",
  species: "Human",
  marked: false,
  id: 1,
  level: 99,
  xp: 0,
  inventory: ["Starship", "Sand-Filter"],
  lp: 5000,
  place: at(5),
  ...extra,
});
const export_ = (...heroes) =>
  JSON.stringify({ version: 7, state: { heroes, active: 1 } });
const load = (...heroes) => parseBackup(export_(...heroes)).heroes;
const top = (h) => h.boxes.findLastIndex((n) => n);
function withRandom(value, run) {
  const original = Math.random;
  Math.random = typeof value === "function" ? value : () => value;
  try {
    return run();
  } finally {
    Math.random = original;
  }
}

// 1. Rarity gates at each boundary.
assert.deepEqual(gates, [1, 3, 10, 25, 50]);
for (const [level, tier] of [
  [1, 0],
  [2, 0],
  [3, 1],
  [9, 1],
  [10, 2],
  [24, 2],
  [25, 3],
  [49, 3],
  [50, 4],
  [99, 4],
]) {
  assert.equal(rarityCap(level), tier);
  // Sealed rewards: drops, World Bosses, bounties and scans all use box().
  const h = hero({ level });
  assert.equal(box(h, 4), tier);
  assert.equal(top(h), tier);
  // A real patrol win with the luckiest possible roll.
  let fighter = hero({ level, place: at(1), drop: 0 });
  fighter.enemy = { ...encounter(1, 1, "Tusken Raider", 0, false), hp: 1 };
  fighter.enemy.shield = fighter.enemy.guard = 0;
  fighter = withRandom(0, () => combat(fighter, 0, now, () => 0.0001));
  assert.equal(fighter.wins, 1);
  assert(top(fighter) <= tier, "drop above gate at " + level);
  // Vault scans.
  const scout = hero({ level, place: at(0) });
  withRandom(0, () => {
    for (let i = 0; i < 6; i++)
      for (const choice of [0, 1]) {
        const next = structuredClone(scout);
        next.scans = { "Tatooine : Mos Eisley : Cantina": i };
        explore(story(next), choice)(next);
        assert(top(next) <= tier);
      }
  });
  // Guild missions.
  const worker = hero({ level, wins: 5 });
  assert(mission(worker));
  assert(worker.mail[0].tier <= Math.min(2, tier));
  // Vendors.
  for (const offer of offers(h)) {
    const buyer = hero({
      level,
      inventory: [],
      place: at(0),
      credits: 1e8,
      marks: 1e6,
      beskar: 1e6,
      lp: 1e6,
      salvage: 1e6,
    });
    const bought = buy(offer.name)(buyer);
    assert.equal(!!bought, level >= offer.level, offer.name + " at " + level);
    assert(buyer.gear.concat(buyer.mail).every((g) => g.tier <= tier));
  }
  // The Slicer keeps boxes above the gate sealed.
  const slicer = hero({ level, boxes: [1, 1, 1, 1, 1], contraband: 5 });
  for (let t = tier + 1; t < 5; t++) {
    const before = JSON.stringify(slicer);
    assert.equal(decode(t)(slicer), false);
    assert.equal(JSON.stringify(slicer), before);
  }
  assert(decode()(slicer));
  assert.deepEqual(
    slicer.boxes,
    [0, 1, 2, 3, 4].map((t) => Number(t > tier)),
  );
  assert.equal(slicer.contraband, 4 - tier);
  assert.equal(decode()(slicer), false);
}
// Daily bounties.
for (const level of [20, 25]) {
  const h = hero({ level });
  for (const [i, p] of pucks(h, now).entries()) {
    track(h, now, p.key, p.goal);
    assert(redeem(h, i, now));
  }
  assert.equal(top(h), rarityCap(level));
}
// World Boss.
{
  const h = hero({ level: 40 });
  for (let i = 0; i < 1500 && event(h, now).hp; i++) {
    h.hp = 1e6;
    strike(h, now + i * 2000);
  }
  assert(h.contraband > 0, "the boss paid sealed loot");
  assert.equal(top(h), 3);
}
// Guaranteed Syndicate Beskar waits for Level 60.
for (const level of [59, 60]) {
  const h = hero({ level, faction: 0, rep: [maxRep, 0, 0] });
  assert.equal(!!redeemStock(h, 0), level === 60);
}
// Speeders are not gear, so they need rank only.
assert(redeemStock(hero({ level: 30, faction: 1, rep: [0, 400, 0] }), 0));

// 2. Beskar is rare, and its odds rise by zone.
assert.deepEqual(
  [at(1), at(2), at(4), at(5), at(6)].map(redChance),
  [0.005, 0.005, 0.015, 0.04, 0.04],
);
const count = (h) =>
  Array.from({ length: 100000 }, (_, i) => roll((i + 0.5) / 100000, h)).filter(
    (t) => t === 4,
  ).length;
assert.equal(count(hero()), 4000);
assert.equal(count(hero({ rimRank: 10 })), 4400);
assert.equal(count(hero({ rimRank: 500 })), 4800);

// 3. Exclusive gear: Level 99, Coruscant 1313 and The Maw only.
assert.deepEqual(
  sets.map((s) => s.planet),
  [5, 6],
);
for (const place of [at(0), at(1), at(4)])
  assert.equal(grantExclusive(hero({ place })), undefined);
assert.equal(grantExclusive(hero({ level: 98 })), undefined);
for (const [i, set] of sets.entries()) {
  let h = hero({ place: at(set.planet) });
  for (let n = 0; n < 6; n++) assert.equal(grantExclusive(h).set, i);
  // Six drops fill six different slots before any repeat.
  assert.deepEqual(
    h.gear.map((g) => g.name).sort(),
    set.pieces.map((p) => p.name).sort(),
  );
  assert(h.gear.every((g) => g.tier === 4 && g.perks.length === 8));
  for (const g of h.gear) g.equipped = true;
  assert.equal(setCount(h, i), 6);
  const plain = structuredClone(h);
  for (const g of plain.gear) delete g.set;
  const expected = stats(plain);
  for (const p of set.pieces) expected[p.stat[0]] += p.stat[1];
  for (const b of set.bonuses) expected[b.perk[0]] += b.perk[1];
  assert.deepEqual(stats(h), expected);
  // Two pieces give only the first bonus.
  h.gear.forEach((g, n) => (g.equipped = n < 2));
  assert.equal(set.bonuses.filter((b) => setCount(h, i) >= b.need).length, 1);
  // Exclusive gear survives a save.
  assert.deepEqual(load(h)[0].gear, h.gear);
}
{
  const forged = hero();
  grant(forged, 1).set = 0;
  assert.throws(() => load(forged));
}

// 4. Levels 1–24 keep their goals. Later goals grow to 2.85 times the old curve.
for (let l = 1; l < 99; l++) {
  assert(xpGoal(l + 1) > xpGoal(l));
  if (l <= 24) assert.equal(xpGoal(l), baseGoal(l));
  else assert(xpGoal(l) > baseGoal(l));
  if (l >= 34) assert.equal(xpGoal(l), Math.floor(2.85 * baseGoal(l)));
}

// 5. Syndicate ranks. Rank 10 needs Level 60, before that rep waits below it.
ranks.forEach((need, i) => {
  assert.equal(rank(need), i + 1);
  if (i) assert.equal(rank(need - 1), i);
});
{
  const h = hero({ level: 59, faction: 0 });
  reputation(h, 1e6);
  assert.equal(h.rep[0], maxRep - 1);
  assert.equal(rank(h.rep[0]), 9);
  assert.equal(reputation(h, 10), "");
  h.level = 60;
  assert.match(reputation(h, 10), /Rank 10/);
  assert.equal(h.rep[0], maxRep);
}

// 6. Hard cap. XP past Level 99 becomes Prestige.
function win(h) {
  h.enemy = { ...encounter(99, 3, "Shadow Droid", 0, false), hp: 1 };
  h.enemy.shield = h.enemy.guard = 0;
  return combat({ ...h, ready: 0 }, 0, now, () => 0.5);
}
{
  const before = hero({ level: 98, xp: xpGoal(98) - 1, place: at(4) });
  let h = win(before);
  assert.equal(h.level, 99);
  assert.equal(h.xp, 0);
  assert(h.rimXp > 0, "overflow is kept as Prestige XP");
  h.rimXp = prestigeGoal(0) - 1;
  h = win(h);
  assert.equal(h.level, 99);
  assert.equal(h.xp, 0);
  assert.equal(h.rimRank, 1);
  assert(h.log.some((l) => l.includes("Prestige Rank 1 reached")));
  assert.equal(nextGoal(h).long, "Prestige Rank 2");
  assert.equal(load(h)[0].rimRank, 1);
}
{
  const h = { rimRank: 0, rimXp: 0 };
  assert.equal(addPrestige(h, prestigeGoal(0) + prestigeGoal(1) + 5), 2);
  assert.deepEqual(h, { rimRank: 2, rimXp: 5 });
  assert(prestigeGoal(1) > prestigeGoal(0));
}
const base = hero();
for (const [r, bonus] of [
  [0, 0],
  [1, 1],
  [prestigeCap, prestigeCap],
  [prestigeCap + 30, prestigeCap],
]) {
  const h = hero({ rimRank: r });
  assert.equal(prestigeBonus(h), bonus);
  // Both values are rounded to whole points.
  const near = (a, b) => assert(Math.abs(a - b * (1 + bonus / 100)) <= 1.2);
  near(maxHP(h), maxHP(base));
  near(attackPower(h), attackPower(base));
}

// 7. Migration from before Phase 10B.
function old(extra) {
  const h = hero({ rep: [0, 0, 0], ...extra });
  for (const key of ["pacing", "rimRank", "rimXp"]) delete h[key];
  return h;
}
{
  // Below 99: level, gear, currencies and the share of the level bar stay.
  const h = old({
    level: 40,
    xp: Math.floor(baseGoal(40) / 2),
    place: at(1),
    credits: 777,
    beskar: 9,
    rep: [250, 900, 0],
    rewards: [0, 3],
    faction: 1,
    boxes: [0, 0, 1, 2, 3],
    contraband: 6,
  });
  grant(h, 4, 3, "Beskar Battle Plate").equipped = true;
  h.presets = [
    { ids: [null, null, null, 1, null, null], bike: -1, spec: h.spec },
    null,
    null,
  ];
  const [n] = load(h);
  assert.equal(n.level, 40);
  assert(Math.abs(n.xp / xpGoal(40) - 0.5) < 1e-4);
  for (const key of [
    "gear",
    "presets",
    "credits",
    "beskar",
    "rewards",
    "boxes",
    "contraband",
    "inventory",
  ])
    assert.deepEqual(n[key], h[key], key);
  assert.deepEqual(n.rep.map(rank), [3, 10, 1]);
  assert.equal(n.rimRank, 0);
  // Equipped Beskar keeps working below its gate. Its sealed boxes wait.
  assert(stats(n).HP > 0);
  assert(decode()(n));
  assert.deepEqual(n.boxes, [0, 0, 0, 0, 3]);
  // The second load changes nothing.
  const once = load(h);
  assert.deepEqual(load(...once), once);
}
for (const [level, share, owed] of [
  [99, 0, 0],
  [99, 0.5, baseGoal(99) / 2],
  [102, 0.25, baseGoal(99) + baseGoal(100) + baseGoal(101) + baseGoal(102) / 4],
]) {
  const h = old({ level, xp: Math.floor(baseGoal(level) * share) });
  const [n] = load(h);
  assert.equal(n.level, 99);
  assert.equal(n.xp, 0);
  let total = n.rimXp;
  for (let r = 0; r < n.rimRank; r++) total += prestigeGoal(r);
  assert(Math.abs(total - owed) <= 2, "Lv " + level);
  assert.deepEqual(load(n)[0], n);
}
// A save claiming more than Level 99 under the new rules is refused.
assert.throws(() => load(hero({ level: 100 })));
// Saves from before the marathon rebalance pass through both migrations.
for (const level of [30, 101]) {
  const h = old({ level, balance: 0, place: at(1), hp: 50, xp: 40 });
  const [n] = load(h);
  assert.equal(n.balance, 1);
  assert.equal(n.pacing, 1);
  assert.equal(n.level, Math.min(99, level));
  assert.deepEqual(load(n)[0], n);
}
console.log("Phase 10B checks passed.");
