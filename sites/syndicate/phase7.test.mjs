import assert from "node:assert/strict";
import { loadout, combat, names } from "./src/combat.ts";
import {
  pledge,
  rank,
  reputation,
  claim,
  milestones,
  redeemStock,
} from "./src/syndicates.ts";
import { nav, stats, roll, track } from "./src/loot.ts";
import { redeem, strike, hourMs, progress, pucks } from "./src/endgame.ts";
import { address, requirement } from "./src/world.ts";
const now = Date.UTC(2026, 1, 1);
function hero(id = 1) {
  return {
    ...loadout("Bounty Hunter"),
    role: "Bounty Hunter",
    id,
    hp: 1080,
    level: 99,
    xp: 0,
    lp: 0,
    inventory: [],
    scans: {},
    place: { planet: 5, region: 0, site: 0 },
    credits: 0,
    beskar: 0,
    marks: 0,
    unread: 0,
  };
}
const h = hero();
assert(pledge(h, 0, now));
assert(!pledge(h, 1, now + 86400000 - 1));
assert.equal(stats(h).Credits, 10);
assert.equal(pucks(h, now).length, 10);
track(h, now, "LP", 50);
assert(redeem(h, 9, now));
assert(!redeem(h, 9, now));
assert.equal(h.rep[0], 25);
for (let i = 0; i < 3; i++) {
  if (i) assert(pledge(h, i, now + i * 86400000));
  if (i === 1) {
    assert.equal(nav(h, 5) + nav(h, 5), 11);
  }
  if (i === 2) {
    assert.equal(stats(h).XP, 10);
    assert.equal(stats(h).Crit, 10);
  }
  assert(!redeemStock(h, 0));
  for (const [j, threshold] of [400, 4000, 45000].entries()) {
    reputation(h, threshold - h.rep[i] - 1);
    assert(!redeemStock(h, j));
    reputation(h, 1);
    assert(redeemStock(h, j));
    assert(!redeemStock(h, j));
  }
  reputation(h, 25);
  assert.equal(rank(h.rep[i]), 10);
}
assert.deepEqual(h.rep, [45000, 45000, 45000]);
assert.deepEqual(h.bikes, [2, 3]);
assert.equal(h.gear.length, 7);
assert(h.gear.every((g) => g.tier === 4 && g.perks.length === 8));
const other = hero(2);
for (let i = 0; i < 10; i++) {
  // Phase 10A: 25 attacks qualify a hero for World Boss credit.
  for (let n = 0; n < 25; n++) {
    h.hp = other.hp = 1080;
    assert(strike(h, now + i * hourMs + n * 2000));
    assert(strike(other, now + i * hourMs + n * 2000));
  }
  assert.equal(milestones([h, other], now + i * hourMs)[2], i);
}
const later = now + 10 * hourMs;
h.wins = 900;
other.wins = 100;
other.marked = true;
other.level = 50;
h.dossiers[names[2]] = 99;
let roster = [h, other];
assert.deepEqual(milestones(roster, later), [1000, 99, 10, 50]);
for (let i = 0; i < 4; i++) {
  roster = claim(roster, 1, i, later);
  assert(roster);
  assert(!claim(roster, 2, i, later));
}
assert.equal(roster[0].beskar, 20);
assert.equal(stats(roster[1]).XP, 2);
assert.equal(stats(roster[1]).Credits, 1);
assert.deepEqual(JSON.parse(JSON.stringify(roster))[1].badges, [0, 1, 2, 3]);
// The Rare Drop badge adds one point. Phase 10B: 0.5% Beskar in early sectors
// and 4% in Level 99 sectors.
for (const end of [false, true]) {
  const looter = {
    ...hero(),
    badges: [2],
    place: { planet: end ? 5 : 1, region: 0, site: 0 },
  };
  const rolls = Array.from({ length: 10000 }, (_, i) =>
    roll((i + 0.5) / 10000, looter),
  );
  assert.equal(rolls.filter((t) => t === 4).length, end ? 400 : 50);
  assert.equal(rolls.filter((t) => t >= 2).length, end ? 2700 : 2350);
}
const seen = new Set();
let earned = 0;
let x = hero();
pledge(x, 1, now);
for (const planet of [5, 6])
  for (let site = 0; site < 3; site++) {
    x.place = { planet, region: 0, site };
    const low = { ...x, level: 98 };
    assert(requirement(low, planet, 0, site));
    assert.equal(combat(low, "patrol"), low);
    assert(!requirement(x, planet, 0, site));
    const before = Number.parseFloat(progress(x).percent);
    for (let i = 0; i < 6; i++) {
      x = combat(x, "patrol", now, () => [0.1, 0.4, 0.9][i % 3]);
      assert(x.enemy.tier >= 3 && x.enemy.tier <= 5);
      seen.add(x.enemy.name);
      earned += [0, 10, 10, 10, 20, 30][x.enemy.tier];
      x.enemy.hp = 1;
      x.enemy.shield = x.enemy.guard = 0;
      x = combat(x, 0, now + 1000 * x.wins, () => 0.5);
    }
    assert.equal(x.clears[address(x.place)], 5);
    assert(Number.parseFloat(progress(x).percent) > before);
  }
// Phase 10B: 10 rep per win, 20 for Tier IV and 30 for Tier V.
assert.equal(x.rep[1], earned);
assert.equal(seen.size, 4);
