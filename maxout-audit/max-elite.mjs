import { readFileSync } from "node:fs";
import { encounter, combat, maxHP, shieldCap, threat } from "./src/combat.ts";
let x = 13211;
const rng = () => (x = (x * 16807) % 2147483647) / 2147483647;
for (const heat of [0, 100])
  for (const tier of [3, 4, 5]) {
    const results = [];
    for (const strategy of ["standard", "burst"]) {
      let dead = 0,
        total = 0;
      for (let i = 1; i <= 3; i++)
        for (const planet of [5, 6])
          for (let site = 0; site < 3; site++) {
            const base = JSON.parse(
              readFileSync("/tmp/maxsaves/seed" + i + ".json"),
            ).state.heroes[0];
            for (let j = 0; j < 100; j++) {
              const place = { planet, region: 0, site };
              let h = {
                ...base,
                place,
                heat,
                hp: maxHP(base),
                shield: shieldCap(base.level),
                ready: 0,
                superAt: 0,
                ordnance: 4,
                cells: 3,
                burst: 0,
                enemy: encounter(
                  threat(place),
                  tier,
                  planet === 5 ? "Syndicate Enforcer" : "Maw Horror",
                  heat,
                  false,
                ),
              };
              let step = 0;
              while (h.enemy && step < 100) {
                let a = 0;
                if (strategy === "burst" && !step) a = "super";
                else if (
                  h.hp < maxHP(h) * 0.55 &&
                  !h.enemy.coverWait &&
                  !h.enemy.covers
                )
                  a = "cover";
                else if (h.enemy.shield && h.cells) a = 1;
                else if (h.ordnance > (strategy === "burst" ? 0 : 3)) a = 2;
                h = combat(h, a, h.ready, rng);
                step++;
              }
              if (h.deaths > base.deaths) dead++;
              total++;
            }
          }
      results.push({ heat, tier, strategy, dead, total });
    }
    console.log(JSON.stringify(results));
  }
