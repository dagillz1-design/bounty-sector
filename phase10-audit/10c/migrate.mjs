// Loads every save in a folder written by Phase 10B through the game's loader.
// Every old value must survive and every new field must start empty.
// Usage: node migrate.mjs dir
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import engine from "../engine.mjs";
const { parseBackup } = engine.backup;
const fresh = {
  lpSpent: 0,
  modules: [0, 0, 0, 0],
  chips: 0,
  signals: {},
  bacta: 0,
  cosmetics: [],
  honor: -1,
  crest: -1,
};
let heroes = 0;
for (const file of readdirSync(process.argv[2])) {
  const text = readFileSync(process.argv[2] + "/" + file, "utf8");
  const save = parseBackup(text);
  JSON.parse(text).state.heroes.forEach((old, i) => {
    assert.equal(old.pacing, 1, file + " is not a Phase 10B save");
    assert.equal(old.modules, undefined, file + " is already current");
    old.boosts = { Boss: 0, Attack: 0, Loot: 0, ...old.boosts };
    assert.deepEqual(save.heroes[i], { ...old, ...fresh }, file);
    heroes++;
  });
  const again = JSON.stringify({ version: 7, state: save });
  assert.deepEqual(parseBackup(again), JSON.parse(again).state);
}
console.log(`${heroes} Phase 10B heroes loaded with every value kept`);
