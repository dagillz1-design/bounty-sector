import assert from "node:assert/strict";
import { loadout, combat, names } from "./src/combat.ts";
import {
  event,
  strike,
  progress,
  checkIn,
  redeem,
  pucks,
  hourMs,
  streak,
  payout,
} from "./src/endgame.ts";
import { track } from "./src/loot.ts";
import { address, planets } from "./src/world.ts";
const now = Date.UTC(2026, 0, 1);
const h = {
  ...loadout("Enforcer"),
  level: 19,
  role: "Enforcer",
  hp: 100,
  xp: 0,
  inventory: [],
  place: { planet: 0, region: 1, site: 0 },
  lp: 0,
  credits: 0,
  marks: 0,
  beskar: 0,
  unread: 0,
  scans: {},
};
assert(!checkIn(h, now));
assert(!redeem(h, 0, now));
h.level = 20;
const next = now + 86400000;
assert(checkIn(h, now));
assert(!checkIn(h, now + 1));
assert(checkIn(h, next));
assert.equal(streak(h, next), 2);
assert.equal(streak(h, next + 2 * 86400000), 0);
for (let i = 0; i < 7; i++) checkIn(h, next + (i + 2) * 86400000);
assert.equal(h.beskar, 1);
const run = combat(h, "patrol", now, () => 0.6);
run.enemy.hp = 1;
const kill = combat(run, 0, now, () => 0.6);
assert.equal(kill.counts[run.enemy.name], 1);
assert.equal(kill.counts.LP, kill.lp);
for (const [i, p] of pucks(h, now).entries()) {
  track(h, now, p.key, p.goal);
  assert(redeem(h, i, now));
  assert(!redeem(h, i, now));
}
// Phase 10B: Legendary contraband waits for Level 25, so Level 20 gets Rare.
assert.equal(h.boxes[2], 10);
assert.equal(h.marks, 30);
assert(pucks(h, next).every((p) => !p.done && !p.paid));
assert.equal(
  new Set([0, 1, 2].map((i) => event(h, now + hourMs * i).name)).size,
  3,
);
assert.equal(event(h, now + hourMs / 2).hunters, 300000);
const credits = h.credits;
assert(strike(h, now));
assert(!strike(h, now + 199));
assert(strike(h, now + 500, "heavy"));
assert.equal(h.ordnance, 1);
assert(strike(h, now + 2000, "super"));
assert(!strike(h, now + 3000, "super"));
for (let i = 1; i <= 350; i++) strike(h, now + 3000 + 10000 * i);
assert(h.deaths > 0);

const b = event(h, now + hourMs - 1);
assert.equal(b.hp, 0);
assert.equal(h.credits - credits, payout(b.damage).credits);
assert.equal(h.boxes[4], payout(b.damage).red);
assert.equal(h.beskar - 1, payout(b.damage).beskar);
assert(!strike(h, now + hourMs - 1));
assert.equal(event(h, now + hourMs).damage, 0);
assert(strike(h, now + hourMs));
assert.notEqual(progress(h).percent, "100.00%");
Object.assign(h, {
  lp: 2000,
  inventory: ["Starship", "Sand-Filter"],
  level: 99,
});
for (const n of names) h.dossiers[n] = 99;
planets.forEach((p, planet) =>
  p.regions.forEach((r, region) =>
    r.sites.forEach(
      (_, site) => (h.scans[address({ planet, region, site })] = 6),
    ),
  ),
);
h.rep = [45000, 45000, 45000];
h.badges = [0, 1, 2, 3];
h.clears = Object.fromEntries(Object.keys(h.scans).map((k) => [k, 5]));
// Phase 10A: five wins without elite kills no longer clear a sector.
assert.equal(progress(h).percent, "83.33%");
h.elites = Object.fromEntries(Object.keys(h.scans).map((k) => [k, [2, 1]]));
assert.equal(progress(h).percent, "100.00%");
console.log("Event, progress and UTC reset rules passed");
