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
const {
  lootCatalog,
  openItems,
  factionItems,
  endgameItems,
  iconOf,
  catalogItem,
} = await import("./src/data/lootCatalog.ts");
const { initial } = await import("./src/hero.ts");
const L = await import("./src/loot.ts");
const { decode, buy, offers } = await import("./src/economy.ts");
const { combat, encounter } = await import("./src/combat.ts");
const S = await import("./src/syndicates.ts");
const { gates } = await import("./src/progression.ts");
const { parseBackup } = await import("./src/backup.ts");
const hero = (extra = {}) => ({
  ...initial("Enforcer"),
  role: "Enforcer",
  species: "Human",
  marked: false,
  id: 1,
  level: 99,
  xp: 0,
  inventory: ["Starship", "Sand-Filter"],
  place: { planet: 5, region: 0, site: 0 },
  ...extra,
});
const load = (h) =>
  parseBackup(JSON.stringify({ version: 7, state: { heroes: [h], active: 1 } }))
    .heroes[0];

// 1. All 150 items, once each, behind the existing level gates.
assert.equal(lootCatalog.length, 150);
assert.equal(new Set(lootCatalog.map((i) => i.name)).size, 150);
assert.deepEqual(
  [0, 1, 2, 3, 4].map((t) => openItems.filter((i) => i.rarity === t).length),
  [30, 30, 30, 24, 24],
);
for (const i of openItems) {
  assert.equal(i.minLevel, gates[i.rarity]);
  assert.equal(i.tag, undefined);
}
for (let tier = 0; tier < 5; tier++)
  for (let slot = 0; slot < 6; slot++)
    assert.equal(
      openItems.filter((i) => i.rarity === tier && i.slot === slot).length,
      tier < 3 ? 5 : 4,
    );
assert(lootCatalog.every((i) => i.flavorText && i.archetype));

// 2. Every open item can be decoded, with its rarity's perks. No exclusive can.
for (let tier = 0; tier < 5; tier++) {
  const seen = new Set();
  for (let n = 0; n < 60; n++) {
    const h = hero({ boxes: [0, 0, 0, 0, 0] });
    h.boxes[tier] = h.contraband = 40;
    decode(tier, 36)(h);
    assert.equal(h.gear.length, 36);
    assert.equal(h.boxes[tier], 4);
    assert.equal(h.contraband, 4);
    for (const g of h.gear) {
      const item = catalogItem(g.name);
      assert.deepEqual([item.rarity, item.slot], [tier, g.slot]);
      assert.equal(g.perks.length, L.rolls[tier]);
      assert.equal(item.tag, undefined);
      seen.add(g.name);
    }
    decode(tier, 36)(h);
    assert.equal(h.boxes[tier], 0);
    assert.equal(decode(tier, 36)(h), false);
  }
  assert.equal(seen.size, tier < 3 ? 30 : 24);
}
{
  // Bulk Decrypt respects gates and leaves other rarities alone.
  const h = hero({ level: 24, boxes: [3, 0, 2, 5, 0], contraband: 10 });
  assert.equal(decode(3, 36)(h), false);
  decode(2, 36)(h);
  assert.deepEqual(h.boxes, [3, 0, 0, 5, 0]);
}

// 3. Level 99 catalog drops: six different items before any repeat.
{
  const h = hero();
  for (let i = 0; i < 6; i++) L.grantEndgame(h);
  assert.deepEqual(
    h.gear.map((g) => g.name).sort(),
    endgameItems.map((i) => i.name).sort(),
  );
  assert(h.gear.every((g) => g.perks.length === 8 && g.set === undefined));
  assert(h.gear.every((g) => iconOf(g).tag === "ENDGAME"));
  assert.equal(L.grantEndgame(hero({ level: 98 })), undefined);
  assert.equal(
    L.grantEndgame(hero({ place: { planet: 4, region: 0, site: 0 } })),
    undefined,
  );
  assert.deepEqual(load(h).gear, h.gear);
}
{
  // A kill picks the catalog a third of the time.
  let catalog = 0,
    set = 0;
  for (let n = 0; n < 900; n++) {
    let step = 0;
    const h = hero({ bacta: 0 });
    h.enemy = { ...encounter(99, 5, "Shadow Droid", 0, false), hp: 1 };
    h.enemy.shield = h.enemy.guard = 0;
    // Low rolls for the drop check, spread evenly for the choice after it.
    const next = combat(h, 0, Date.now(), () =>
      ++step % 2 ? 0.001 : ((n * 7 + step) % 900) / 900,
    );
    for (const g of next.gear) g.set === undefined ? catalog++ : set++;
  }
  assert(catalog > 0 && set > 0);
}

// 4. Syndicate exclusives: Rank 10, Level 60, once each. Old claims stay put.
factionItems.forEach((item, n) => {
  const f = item.faction,
    i = 3 + (n % 2);
  assert.equal(S.stock[f][i].name, item.name);
  const rep = [0, 0, 0];
  rep[f] = S.maxRep;
  const h = hero({ faction: f, rep, level: 60 });
  assert.equal(S.redeemStock({ ...h, level: 59 }, i), false);
  assert.equal(
    S.redeemStock({ ...h, rep: rep.map((r) => Math.max(0, r - 1)) }, i),
    false,
  );
  assert(S.redeemStock(h, i));
  assert.equal(S.redeemStock(h, i), false);
  assert.equal(h.gear[0].name, item.name);
  assert.equal(iconOf(h.gear[0]).tag, "FACTION");
  assert.deepEqual(
    load({ ...h, place: { planet: 0, region: 0, site: 0 } }).rewards,
    h.rewards,
  );
});
const keys = [0, 1, 2].flatMap((f) =>
  [0, 1, 2, 3, 4].map((i) => S.rewardKey(f, i)),
);
assert.equal(new Set(keys).size, 15);
assert.deepEqual(
  [S.rewardKey(0, 0), S.rewardKey(1, 0), S.rewardKey(2, 2)],
  [0, 3, 8],
);

// 5. Signature perks count only while equipped.
for (const item of [...factionItems, ...endgameItems]) {
  const h = hero();
  const g = L.grant(h, 4, item.slot, item.name, []);
  const idle = L.stats(h);
  g.equipped = true;
  const worn = L.stats(h);
  g.name = "Old gear";
  const plain = L.stats(h);
  for (const [key, value] of item.signature.stats)
    assert.equal(worn[key] - plain[key], value);
  assert.deepEqual(
    Object.values(worn)
      .map((v, i) => v - Object.values(idle)[i])
      .reduce((a, b) => a + b, 0),
    item.signature.stats.reduce((n, [, v]) => n + v, 0),
  );
}
{
  const h = hero();
  assert.equal(L.nav({ ...h, lpTenths: 0 }, 1000), 1000);
  L.grant(h, 4, 5, "Kessel Spice-Runner Cloak", []).equipped = true;
  assert.equal(L.nav({ ...h, lpTenths: 0 }, 1000), 1030);
  assert.equal(L.dropBonus(h), 1.03);
}

// 6. Gear owned before the catalog keeps its name and still gets an icon.
{
  const h = hero();
  const old = L.grant(h, 2, 0, "Guild Carbine");
  assert.deepEqual(load(h).gear, [old]);
  assert.deepEqual(iconOf(old), { kind: "carbine", tier: 2, tag: undefined });
  assert.equal(iconOf(L.grantExclusive(h)).tag, "ENDGAME");
}

// 7. Toasts list only what the last action added.
{
  const a = hero({ boxes: [0, 1, 0, 0, 0], contraband: 1 });
  L.grant(a, 1, 0);
  const b = structuredClone(a);
  L.box(b, 3);
  L.box(b, 3);
  const g = L.grant(b, 4, 2);
  assert.deepEqual(L.gains(a, b), {
    gear: [g],
    boxes: [{ tier: 3, count: 2 }],
  });
  assert.deepEqual(L.gains(b, b), { gear: [], boxes: [] });
}

// 8. Forged gear also comes from the catalog, and caches show their crate.
{
  const h = hero({
    place: { planet: 0, region: 0, site: 0 },
    credits: 1e6,
    salvage: 100,
    beskar: 20,
  });
  assert(buy("Helmet schematic")(h));
  assert.equal(catalogItem(h.gear[0].name).slot, 4);
  assert.deepEqual(
    offers(h).flatMap((o) => o.crate ?? []),
    [2, 3, 4],
  );
}
console.log(
  "150-item catalog, decoding, exclusives, signatures and drops passed",
);
