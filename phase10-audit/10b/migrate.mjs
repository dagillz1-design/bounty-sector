// Loads every save in a folder written before Phase 10B through the game's own
// loader and checks what may and may not change. Usage: node migrate.mjs dir
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import engine from "../engine.mjs";
const { parseBackup } = engine.backup;
const { baseGoal, xpGoal, prestigeGoal } = engine.progression;
const { rank } = engine.syndicates;
const moved = ["level", "xp", "rep", "pacing", "rimRank", "rimXp"];
let capped = 0,
  below = 0;
for (const file of readdirSync(process.argv[2])) {
  const text = readFileSync(process.argv[2] + "/" + file, "utf8");
  const old = JSON.parse(text).state.heroes;
  const save = parseBackup(text);
  save.heroes.forEach((h, i) => {
    const o = old[i];
    assert.equal(o.pacing, undefined, file + " is already migrated");
    for (const key of Object.keys(o))
      if (!moved.includes(key) && key !== "raid" && key !== "victories")
        assert.deepEqual(h[key], o[key], file + " " + key);
    assert.deepEqual(
      h.rep.map(rank),
      o.rep.map((n) => Math.min(10, 1 + Math.floor(n / 100))),
    );
    if (o.level >= 99) {
      capped++;
      let owed = o.xp;
      for (let l = 99; l < o.level; l++) owed += baseGoal(l);
      let paid = h.rimXp;
      for (let r = 0; r < h.rimRank; r++) paid += prestigeGoal(r);
      assert.equal(h.level, 99);
      assert(Math.abs(paid - owed) <= 2);
    } else {
      below++;
      assert.equal(h.level, o.level);
      assert(
        Math.abs(h.xp / xpGoal(h.level) - o.xp / baseGoal(o.level)) < 1e-3,
      );
    }
  });
  const again = JSON.stringify({ version: 7, state: save });
  assert.deepEqual(parseBackup(again), JSON.parse(again).state);
}
console.log(`migrated ${capped} heroes at 99+ and ${below} below 99`);
