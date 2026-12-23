# Marathon balance checks

Run `node --test *.test.mjs qa65/*.test.mjs` under Node 24. After a production build, run `node balance-mobile.mjs /path/to/previous/dist` with Chromium installed to check a two-hero upgrade, reload, retreat and backup.

The seeded marathon test runs 300 fresh Smuggler duels per tier per checkpoint at zero Heat. Each group starts with level, HP, Attack, Defense, Crit and Evade. Result columns give tier, mean taps, mean percent HP lost, percent defeated, mean milliseconds to resolution and XP. Defeats count as 100% loss. Timing assumes immediate input after cooldown and excludes menus and reaction time.

| Level | Equipment | Tier I loss | Tier II loss | Tier III loss |
| --- | --- | --- | --- | --- |
| 1 | Starter | 13% | 49% | 43% |
| 10 | Blue | 13% | 41% | 40% |
| 25 | Blue | 16% | 47% | 46% |
| 50 | Purple | 12% | 37% | 38% |
| 99 | Red | 13% | 35% | 30% |

These measure a standard target at a representative location with evenly distributed perks. Tier I uses primary attacks. Tier II opens with ion fire. Tier III and above spend extra cells and one heavy round, which can reduce incoming damage below Tier II. No cover or supers are used in these samples. Tier I and II at 99 are synthetic comparisons because endgame spawns start at Tier III. A separate Tier V test uses Heavy Gunner and stocked ordnance to confirm a prepared build can win.

## Phase 10A

Tier IV is now 4.2× HP and 2.55× Attack, Tier V 6.0× and 3.1×. The table above covers Tiers I–III, whose multipliers did not change. See [PHASE_10.md](../../PHASE_10.md) for tier floors, Flee, quotas and measured win rates.

## Phase 10B

XP goals above Level 24, rarity gates, Beskar odds, Syndicate thresholds and Prestige are in `src/progression.ts`, `src/loot.ts` and `src/syndicates.ts`. The table above is unaffected, because it measures fixed equipment at fixed levels. Measured pacing is in [PHASE_10.md](../../PHASE_10.md).

## Phase 10C

LP and Credit rates are in `src/combat.ts`, upgrade and infusion prices in `src/workbench.ts`, module prices in `src/shipyard.ts`, vendor prices in `src/economy.ts` and status items in `src/cosmetics.ts`. All spending goes through `src/wallet.ts`.
