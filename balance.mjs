import { buy } from "./src/economy.ts";
import { ships } from "./src/world.ts";
import { combat, loadout, specs, maxHP } from "./src/combat.ts";
import { planets, requirement } from "./src/world.ts";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
let seed = 18295;
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const zones = [];
planets.forEach((p, planet) =>
  p.regions.forEach((r, region) =>
    r.sites.forEach((s, site) => {
      if (planet || region)
        zones.push({
          name: planet>=5?s:planet ? p.name : region === 1 ? s : r.name,
          place: { planet, region, site },
        });
    }),
  ),
);
assert.equal(zones.length, 25);
function create(role, marked) {
  const h = {
    ...loadout(role),
    role,
    marked,
    level: 1,
    xp: 0,
    lp: 0,
    beskar: 0,
    credits: 0,
    inventory: [],
    place: zones[0].place,
  };
  return { ...h, hp: maxHP(h) };
}
function fight(hero, mixed) {
  let h = combat(hero, "patrol", hero.ready, random),
    taps = 0;
  const { tier, boss } = h.enemy;
  while (h.enemy) {
    const e = h.enemy;
    const action =
      process.env.COVER && !e.coverWait && h.hp < maxHP(h) * 0.72
        ? "cover"
        : !mixed
          ? 0
          : h.ordnance && (boss || tier >= 3)
            ? 2
            : h.cells && (e.shield || e.name.includes("Droid"))
              ? 1
              : 0;
    h = combat(h, action, h.ready, random);
    if (action !== "cover") taps++;
    assert(taps < 100);
  }
  return { h, taps, tier, boss, won: h.wins > hero.wins };
}
const rows = [],
  streaks = [];
let fights = 0;
for (const mixed of [false, true])
  for (const marked of [false, true]) {
    const results = zones.map(() => []),
      runs = zones.map(() => []);
    for (const role of Object.keys(specs))
      for (let run = 0; run < Number(process.env.RUNS || 100); run++) {
        let h = create(role, marked);
        const pending = new Set(zones.keys());
        for (let step = 0; pending.size; step++) {
          assert(step < 5000);
          for (const i of pending) {
            const { place } = zones[i];
            if (
              place.planet && place.planet<5 &&
              h.level >= 5 &&
              !h.inventory.includes(ships[place.planet])
            )
              buy(ships[place.planet])(h);
            if (requirement(h, place.planet, place.region, place.site))
              continue;
            pending.delete(i);
            const before = seed;
            seed = (before ^ Math.imul(i + 1, 2654435761)) >>> 0;
            let live = { ...h, place, heat: 0 };
            for (let n = 0; n < 20; n++) {
              const f = fight(live, mixed);
              runs[i].push({ boss: f.boss, won: f.won, taps: f.taps, role });
              live = f.h;
            }
            // Keep the isolated encounter benchmarks reproducible.
            seed = before;
            for (const heat of [0, 100])
              for (const boss of [false, true]) {
                const sample = {
                  ...h,
                  place,
                  heat,
                  wins: boss ? 4 : 0,
                  shield: 25,
                  hp: maxHP(h),
                  xp: 0,
                };
                const f = fight(sample, mixed);
                results[i].push({
                  role,
                  heat,
                  boss,
                  level: h.level,
                  step,
                  won: +f.won,
                  taps: f.taps,
                  one: +(f.taps === 1 && f.won),
                  tier: f.tier,
                });
                fights++;
              }
          }
          if (pending.size) h = fight(h, mixed).h;
        }
      }
    results.forEach((all, i) => {
      for (const boss of [false, true]) {
        const group = runs[i].filter((x) => x.boss === boss);
        streaks.push([
          zones[i].name,
          mixed ? "Mixed" : "Primary",
          marked ? "Death Mark" : "Standard",
          boss ? "Boss" : "Regular",
          group.length,
          group.filter((x) => !x.won).length,
          group.filter((x) => x.taps === 1 && x.won).length,
        ]);
      }
      for (const heat of [0, 100])
        for (const boss of [false, true])
          for (const role of ["All", ...Object.keys(specs)]) {
            const a = all.filter(
              (r) =>
                r.heat === heat &&
                r.boss === boss &&
                (role === "All" || role === r.role),
            );
            const avg = (key, m = 1) =>
              +((a.reduce((s, r) => s + r[key], 0) * m) / a.length).toFixed(2);
            const median = (k) =>
              a.map((r) => r[k]).sort((a, b) => a - b)[
                Math.floor(a.length / 2)
              ];
            rows.push([
              zones[i].name,
              mixed ? "Mixed" : "Primary",
              marked ? "Death Mark" : "Standard",
              role,
              heat,
              boss ? "Boss" : "Regular",
              a.length,
              median("step"),
              median("level"),
              avg("won", 100),
              avg("taps"),
              avg("one", 100),
            ]);
          }
    });
  }
const header = [
  "Zone",
  "Strategy",
  "Mode",
  "Role",
  "Heat",
  "Encounter",
  "Samples",
  "Median fights to unlock",
  "Median level",
  "Win %",
  "Mean attacks",
  "One-shot %",
];
writeFileSync(
  process.env.COVER ? "cover-balance.csv" : "balance.csv",
  [header, ...rows].map((r) => r.join(",")).join("\n") + "\n",
);
console.log(fights);
for (const z of zones) {
  const a = rows.filter((r) => r[0] === z.name && r[3] === "All");
  console.log(
    z.name,
    a[0][8],
    a[0][10],
    a[0][11],
    a
      .filter((r) => r[4] === 100)
      .map((r) => r[9])
      .join("/"),
  );
}

writeFileSync(
  process.env.COVER ? "cover-patrols.csv" : "patrols.csv",
  [
    [
      "Zone",
      "Strategy",
      "Mode",
      "Encounter",
      "Fights",
      "Deaths",
      "One-shot wins",
    ],
    ...streaks,
  ]
    .map((r) => r.join(","))
    .join("\n") + "\n",
);
