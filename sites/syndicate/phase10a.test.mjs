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
const { combat, scout, relocate, encounter, maxHP } =
  await import("./src/combat.ts");
const { planets, address, minTier, sectorStatus, clearText } =
  await import("./src/world.ts");
const { strike, event, hourMs, progress, raidLimit } =
  await import("./src/endgame.ts");
const { milestones, qualified, bossHP } = await import("./src/syndicates.ts");
const { parseBackup } = await import("./src/backup.ts");
const now = Date.UTC(2026, 11, 1);
const at = (planet, region, site) => ({ planet, region, site });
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
  place: at(5, 0, 0),
  ...extra,
});
const foe = (tier, h, extra) => ({
  ...encounter(99, tier, "Shadow Droid", h.heat, false),
  ...extra,
});

// Flee restores a quarter, never overheals, and cannot be skipped by travel.
let h = hero({ hp: 100 });
h.enemy = foe(3, h);
const max = maxHP(h);
let fled = combat(h, "flee", now);
assert.equal(fled.hp, 100 + Math.floor(max / 4));
assert.equal(combat({ ...h, hp: max - 1 }, "flee", now).hp, max);
const away = relocate(h, at(1, 0, 0), now);
assert.equal(away.hp, fled.hp);
assert.equal(combat(away, "patrol", now + 14999), away);
const home = relocate({ ...h, heat: 90 }, at(0, 0, 0), now);
assert.equal(home.hp, max);
assert.equal(home.heat, 0);
const back = relocate(home, at(5, 0, 0), now + 5000);
assert.equal(combat(back, "patrol", now + 14999), back);
assert(combat(back, "patrol", now + 15000).enemy);
// Travel between sectors gives no healing.
assert.equal(relocate(hero({ hp: 5 }), at(4, 0, 0), now).hp, 5);

// Tier floors, for every sector, across the whole random range.
const expected = (marked, planet, region, site) => {
  if (planet >= 5 || (!planet && region >= 3)) return marked ? 4 : 3;
  if (!planet) return marked && region === 1 && site >= 5 ? 2 : 1;
  return (marked ? [0, 3, 3, 4, 4] : [0, 1, 2, 2, 3])[planet];
};
for (const marked of [false, true])
  planets.forEach((p, planet) =>
    p.regions.forEach((r, region) =>
      r.sites.forEach((_, site) => {
        const place = at(planet, region, site);
        const floor = expected(marked, planet, region, site);
        assert.equal(minTier(marked, place), floor, address(place));
        for (const heat of [0, 100])
          for (let i = 0; i < 100; i++) {
            const e = scout(
              hero({ marked, place, heat }),
              now,
              () => (i + 0.5) / 100,
            );
            assert(e.tier >= floor && e.tier <= 5);
          }
      }),
    ),
  );
// A stale or crafted target below the floor is refused.
h = hero({ marked: true });
assert.equal(combat(h, { target: foe(3, h) }, now), h);

// Ambushes: only above 50% Heat, one tier over the floor, never a downgrade.
const contact = (h, tier, r, extra) =>
  combat(h, { target: foe(tier, h, extra) }, now, () => r).enemy;
assert.equal(contact(hero({ heat: 50 }), 3, 0).ambush, undefined);
const trap = contact(hero({ heat: 60 }), 3, 0);
assert(trap.ambush && trap.tier === 4);
assert.equal(contact(hero({ heat: 60 }), 3, 0.08).tier, 3);
assert.equal(contact(hero({ heat: 60 }), 5, 0).tier, 5);
assert.equal(contact(hero({ heat: 60 }), 3, 0, { boss: true }).tier, 3);
assert.equal(contact(hero({ heat: 60, marked: true }), 4, 0).tier, 5);

// Sector quotas. Elite kills also count toward the five wins.
const key = address(at(5, 0, 0));
h = hero();
const win = (tier) => {
  h.ready = 0;
  h.enemy = foe(tier, h, { hp: 1, shield: 0 });
  h = combat(h, 0, now, () => 0.5);
};
for (let i = 0; i < 8; i++) win(3);
assert(!sectorStatus(h, key).cleared);
win(4);
win(4);
win(4);
assert(!sectorStatus(h, key).cleared);
assert.match(clearText(h, h.place), /5\/5 wins · Tier IV 2\/2 · Tier V 0\/1/);
const partial = Number.parseFloat(progress(h).percent);
win(5);
assert(sectorStatus(h, key).cleared);
assert(Number.parseFloat(progress(h).percent) > partial);

// World Boss participation: 2% of max HP or 25 attacks.
assert.equal(bossHP * 0.02, 12000);
for (const level of [1, 4, 5, 19, 20, 99]) assert(raidLimit(level) >= 12000);
assert(!qualified({ damage: 11999, hits: 24 }));
assert(qualified({ damage: 12000, hits: 1 }));
let r = hero({ level: 1, place: at(0, 0, 0), hp: 100 });
assert(strike(r, now, "primary", () => 0.5));
assert(!event(r, now).qualified);
assert.equal(milestones([r], now + 2 * hourMs)[2], 0);
assert(strike(r, now + hourMs, "primary", () => 0.5));
assert.deepEqual(r.victories, []);
for (let i = 1; i < 25; i++) {
  r.hp = 100;
  assert(!event(r, now + hourMs).qualified);
  assert(strike(r, now + hourMs + i * 2000, "primary", () => 0.5));
}
assert(event(r, now + hourMs).qualified);
assert.equal(milestones([r], now + 2 * hourMs)[2], 1);
// Loot held before qualification is paid once, in full, on qualifying.
r = hero({ hp: 9e5 });
r.raid = { hour: event(r, now).hour, damage: 11000, last: 0, hits: 3 };
r.ordnance = 50;
for (let i = 1; event(r, now).damage < 60000; i++) {
  r.hp = 9e5;
  assert(strike(r, now + i * 2000, "heavy", () => 0.5));
}
assert.equal(r.beskar, 1);
assert.equal(r.boxes[3], Math.floor(r.raid.damage / 25000));

// Saves written before Phase 10A.
const old = hero({
  lp: 5000,
  wins: 40,
  clears: { [key]: 5, [address(at(5, 0, 1))]: 4 },
  victories: [7],
  badges: [2],
  raid: { hour: 9, damage: 40, last: 5 },
});
for (const k of ["elites", "grandfathered", "restUntil"]) delete old[k];
const load = (heroes) =>
  parseBackup(JSON.stringify({ version: 7, state: { heroes, active: 1 } }));
const saved = load([old]).heroes[0];
assert.deepEqual(saved.grandfathered, [key]);
assert(sectorStatus(saved, key).cleared);
assert(!sectorStatus(saved, address(at(5, 0, 1))).cleared);
assert.deepEqual(saved.victories, [7, 9]);
for (const [k, v] of Object.entries(old))
  if (!["raid", "victories"].includes(k)) assert.deepEqual(saved[k], v, k);
// Loading again changes nothing and grants nothing.
assert.deepEqual(load([saved]).heroes[0], saved);
const later = { ...saved, clears: { ...saved.clears } };
later.clears[address(at(5, 0, 1))] = 5;
assert(!sectorStatus(load([later]).heroes[0], address(at(5, 0, 1))).cleared);
console.log("Phase 10A rules passed");
