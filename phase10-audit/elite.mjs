// Isolated fights with real end-of-run builds. Usage: node elite.mjs saves-dir
// CRAFTED=1 adds a Kyber Overcharge and one Bacta Reserve to every fight.
// PRESTIGE=n sets the heroes' Prestige rank.
import { readFileSync, readdirSync } from "node:fs";
import engine, { seeded } from "./engine.mjs";
const { combat, encounter, maxHP, shieldCap, threat } = engine.combat;
const { parseBackup } = engine.backup;
const dir = process.argv[2];
const saves = readdirSync(dir).slice(0, +process.argv[3] || 6);
const rng = seeded(7);
// Heavy rounds, Super, and how many times the player will Take Cover.
const strategies = {
  primary: { heavy: 0, special: 0, covers: 0 },
  standard: { heavy: 1, special: 3, covers: 1 },
  defensive: { heavy: 1, special: 3, covers: 9 },
  "super only": { heavy: 0, special: 3, covers: 1, super: true },
  prepared: { heavy: 4, special: 3, covers: 1, super: true },
};
const cap = (s) => s.replace(".json", "");
console.log("mode,heat,tier,strategy,hero,class,fights,wins,winPercent");
for (const marked of [false, true])
  for (const heat of [0, 100])
    for (const tier of marked ? [4, 5] : [3, 4, 5])
      for (const [name, s] of Object.entries(strategies))
        for (const file of saves) {
          const base = {
            // The game's own loader, so older saves are migrated first.
            ...parseBackup(readFileSync(dir + "/" + file, "utf8")).heroes[0],
            marked,
            ...(process.env.PRESTIGE && { rimRank: +process.env.PRESTIGE }),
          };
          // PLAIN=1 strips Phase 10C ship modules and gear upgrades.
          if (process.env.PLAIN) {
            base.modules = [0, 0, 0, 0];
            base.gear = base.gear.map((g) => ({ ...g, plus: 0 }));
          }
          // Saves can hold unused consumables. Only CRAFTED=1 may use them.
          const crafted = !!process.env.CRAFTED;
          base.boosts = {
            ...base.boosts,
            Boss: 0,
            Loot: 0,
            Attack: crafted ? Infinity : 0,
          };
          base.bacta = Number(crafted);
          let wins = 0,
            total = 0;
          for (const planet of [5, 6])
            for (let site = 0; site < 3; site++)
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
                  ordnance: s.heavy,
                  cells: s.special,
                  burst: 0,
                  enemy: encounter(
                    threat(place),
                    tier,
                    planet === 5 ? "Syndicate Enforcer" : "Maw Horror",
                    heat,
                    false,
                  ),
                };
                for (let step = 0; h.enemy && step < 200; step++) {
                  const e = h.enemy;
                  const a =
                    s.super && !step
                      ? "super"
                      : h.hp < maxHP(h) * 0.55 &&
                          !e.coverWait &&
                          (e.covers ?? 0) < s.covers
                        ? "cover"
                        : e.shield && h.cells
                          ? 1
                          : h.ordnance
                            ? 2
                            : 0;
                  h = combat(h, a, h.ready, rng);
                }
                wins += h.wins - base.wins;
                total++;
              }
          console.log(
            [
              marked ? "Death Mark" : "Standard",
              heat,
              tier,
              name,
              cap(file),
              base.role,
              total,
              wins,
              ((100 * wins) / total).toFixed(1),
            ].join(","),
          );
        }
