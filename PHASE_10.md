# Phase 10

Status: 10A, 10B and 10C are implemented in `sites/syndicate/`. Later phases have not been started. The live ChatGPT Sites deployment is unchanged until someone publishes a build there.

# Wait after defeat

Losing to a patrol enemy or a World Boss blocks every new fight for 15 seconds, World Bosses included. HP is still restored in full, and nothing is lost. The Hyperdrive shortens Flee recovery only. This was added after the 100-account runs below. Three accounts rerun with it all reached 100%, in 77 to 78 hours.

# Phase 10C: currency and spending

## Income

- **Nav-Data (LP).** Tatooine pays 30% of its old LP. Elsewhere, heroes start at 30% and rise to full pay between Levels 15 and 25. Death Mark heroes start at 22%, because their tougher targets pay more per kill. Level 99 zones always follow the hero's level.
- **Spending LP never locks a sector.** Tatooine sectors open on total LP charted, which is the balance plus everything spent.
- **Credits.** Tier I to III patrol enemies pay up to 20% less from zone Level 15 to 60 and above. Bosses, Tiers IV and V and bounty rewards are unchanged.

## Gear upgrades and infusion

Blue, Purple and Red gear can be upgraded from +1 to +10 in My Inventory, linked from The Slicer. Each step adds 2% of the item's base stats, above the gear caps. Each step costs 60% more Credits than the last.

| One item to +10 | Credits | Parts | Beskar (+8 to +10) |
| --- | --- | --- | --- |
| Blue | 326,900 | 110 | 26 |
| Purple | 907,900 | 165 | 29 |
| Red | 2,178,900 | 220 | 35 |

Power Infusion was free. It now costs Credits that double every 25 Power: 8,000 at Power 50, 32,000 at 100 and 128,000 at 150 for Red. Purple costs 35% of that and Blue 12.5%. Upgrades and perks survive infusion. Selling or scrapping an upgraded item asks first and does not refund upgrades.

## Starship modules

Four modules are sold at the Shipwright to heroes who own a ship and have reached Level 5. Each has five tiers costing 5,000, 40,000, 200,000, 750,000 and 2,000,000 Credits, plus 500, 3,000, 15,000, 40,000 and 100,000 LP. All four cost 11,980,000 Credits and 634,000 LP.

| Module | Per tier | At Tier 5 |
| --- | --- | --- |
| Hyperdrive | −2 s Flee recovery, +3% LP | 5 s recovery, +15% LP |
| Shield Generator | +2% Max HP | +10% |
| Cargo Hold | +3% Contraband drop rate | +15% |
| Targeting Array | +3% damage to patrol and World Bosses | +15% |

## New vendors

**Nav-Data Quartermaster** trades only in LP, only in Mos Eisley, from Level 50.

| Item | LP |
| --- | --- |
| Rare Cache | 1,500 |
| Legendary Cache | 6,000 |
| Beskar Cache (Level 60) | 40,000 |
| Boss Hunter stim: +25% boss damage for 15 minutes | 8,000 |
| Sector Scan reset chip | 3,000 |

A chip adds six deep signals to a fully scanned sector. They pay 6,000 Credits, 400 LP or Rare and Legendary Contraband. Game Progress never drops, and a chip cannot repay its own LP cost.

**Fabricator** crafts from Credits, parts and Beskar, from Level 50.

| Recipe | Credits | Parts | Beskar |
| --- | --- | --- | --- |
| Bacta Reserve: revives at 50% HP once per patrol fight, carry 10 | 40,000 | 12 | 1 |
| Kyber Overcharge: +15% damage for 30 minutes | 100,000 | 20 | 2 |
| Contraband Magnet: +25% Rare Drop Rate for 30 minutes | 75,000 | 20 | 2 |
| Red schematic for a chosen slot (Level 60) | 400,000 | 80 | 20 |

**Limited Emblems** now sells four titles and three emblems with no combat effect.

| Cosmetic | Credits | Beskar |
| --- | --- | --- |
| Title: Rim Magnate | 500,000 | 50 |
| Title: Shadow Broker | 1,500,000 | 100 |
| Title: Beskar Baron | 3,000,000 | 175 |
| Title: Legend of the Outer Rim | 5,000,000 | 250 |
| Emblem: Hunter's Star | 750,000 | 75 |
| Emblem: Crossed Sabers | 2,000,000 | 125 |
| Emblem: Kyber Crown | 5,000,000 | 250 |

## Save migration

Save keys and `version: 7` are unchanged. Every new field starts empty, so nothing is converted. All 200 heroes in the 100 simulated Phase 10B saves loaded with every value kept. A save written by Phase 10C should not be moved back to an older build.

## Results

100 simulated accounts that spend on modules, upgrades, infusion, schematics and cosmetics. See [phase10-audit/10c](phase10-audit/10c/README.md).

| Median | Phase 10B | Phase 10C |
| --- | --- | --- |
| LP charted by Level 10, Standard | 2,853 | 844 |
| LP charted by Level 15, Standard | 7,472 | 2,314 |
| LP charted by Level 10, highest of 200 heroes | not recorded | 1,770 |
| Credits held at Level 99 | 29.9 million | 0.4 million |
| Level 99 | 48.7 h | 39.2 h |
| Whole account | 94.4 h | 76.8 h |

- All 100 accounts reached 100%, in 71.3 to 83.3 hours.
- Six accounts that bought no 10C items took a median 94.9 hours, reached Level 99 in 48.8 and ended with 27.4 million Credits.
- Everything on sale once (six Red items to +10, all modules and all cosmetics) costs about 42.8 million Credits. The median Standard hero earned 26.5 million by 100% completion.

| Level 99, normal Heat | Without modules and upgrades | With them |
| --- | --- | --- |
| Standard, Tier IV, standard tactics | 51.7% | 85.6% |
| Standard, Tier V, standard tactics | 2.9% | 19.2% |
| Death Mark, Tier IV, standard tactics | 3.6% | 11.9% |
| Death Mark, Tier V, Super and four Heavy | 65.6% | 88.5% |

## Known issues

- Investing makes levelling faster: 39 hours to Level 99 instead of 49, or 2.4 times the Phase 10A pace instead of 3.
- LP still piles up. The simulated heroes finished with a median 872,000 LP because they bought no Quartermaster goods. Consumables were tested by rule, not in the full account runs.
- Existing heroes keep the Credits and LP they already have, so a rich hero can buy a lot on day one.

# Phase 10B: loot, progression and Prestige

## Rarity gates

| Rarity | Minimum hero level |
| --- | --- |
| Common | 1 |
| Uncommon | 3 |
| Rare | 10 |
| Legendary | 25 |
| Beskar | 50 |
| Syndicate Beskar from the Quartermaster | 60, plus the faction rank |
| Exclusive sets | 99, in Coruscant 1313 and The Maw only |

- Drops, World Boss crates, bounties and scans are all sealed through one function that lowers the tier to what the hero may own.
- The Slicer refuses boxes above the gate. They stay sealed until the level is reached, including boxes from older saves.
- Vendors show the required level. Speeders are not gear, so they need rank only.
- Beskar odds per drop are 0.5% in most sectors, 1.5% on Mandalore and 4% in Level 99 zones. They were 1% and 8%.
- Gear already owned is never removed, downgraded or unequipped.

**Exclusive sets.** Underworld Regent drops in Coruscant 1313 and favours Attack. Event Horizon drops in The Maw and favours HP and Defense. Each has six named pieces with a named perk, and bonuses at 2, 4 and 6 equipped. The chance per win is 1.5% at Tier III, 3% at Tier IV and 6% at Tier V. Slots not yet collected drop first. These bonuses sit above the normal gear caps.

## XP

Levels 1–24 keep the old goals. From Level 25 a multiplier ramps up and holds at 2.85× from Level 34. Above Level 20, Standard heroes earn less XP in sectors they have outgrown: the old reduction is squared. Death Mark heroes keep the gentler reduction, because their sectors already start at harder tiers.

## Syndicates

Rank thresholds are 0, 150, 400, 900, 1,800, 4,000, 8,500, 16,000, 28,000 and 45,000. A win pays 10 reputation, 20 for Tier IV and 30 for Tier V. Rank 10 opens at Level 60. Before that, reputation stops one point short.

## Level 99 and Outer Rim Prestige

Level 99 is a hard cap. XP earned there goes to Prestige. Rank 1 costs 12,000,000 XP and each later rank costs 3,000,000 more. Each rank adds 1% Max HP, 1% Attack and 1% Rare Drop Rate (a relative increase in Rare, Legendary, Beskar and exclusive odds). **The bonuses stop at 20%**, and ranks past 20 keep counting on the badge. The badge appears on the Hub, roster, Hero page and Comms. Bonuses belong to the hero that earned them. The old per-kill "prestige" counter is now labelled Renown.

At 40 ranks, a trial without the cap won 98–100% of Tier IV and 44–78% of Tier V fights with everyday tactics, which removes the need to prepare. At 20 those are 80–95% and 16–45%.

## Save migration

Save keys and `version: 7` are unchanged. New fields are `pacing`, `rimRank`, `rimXp` and `set` on gear. A hero without `pacing` is migrated once:

- Below 99, the level and the filled share of the XP bar stay the same.
- At 99 or above, the hero becomes Level 99 and all XP past the start of Level 99 becomes Prestige XP, one for one.
- Syndicate ranks and progress within the rank stay the same. Claimed rewards stay claimed.
- Gear, loadouts, currencies, sealed boxes and everything else are kept, and the previous save is still copied to `syndicate-account-v7-previous`.

A save written by Phase 10B may not import into an older build, including the current live game.

## Results

100 simulated accounts, each with a Standard hero to 100% and a Death Mark hero to Level 50. See [phase10-audit/10b](phase10-audit/10b/README.md).

| Median | Phase 10A | Phase 10B |
| --- | --- | --- |
| Level 20 | 1.4 h | 2.0 h |
| Level 50 | 4.9 h | 13.1 h |
| Level 99 | 16.2 h | 48.7 h |
| First Beskar | Level 4 | Level 51 |
| Beskar in all six slots | Level 35.5 | Level 65 |
| All three factions at Rank 10 | about Level 24 | Level 63 |
| Death Mark to Level 50 | 12.3 h | 42.9 h |
| Whole account | 30.9 h | 94.4 h |

All 100 accounts reached 100% with no softlock. Account time ran from 85.0 to 107.7 hours, and 14 accounts passed 100. All 100 Phase 10A simulated saves (100 heroes at 99 or above and 100 below) migrated correctly.

| Prestige rank | 0 | 10 | 20 |
| --- | --- | --- | --- |
| Standard, Tier IV, standard tactics | 58.0% | 79.8% | 92.2% |
| Standard, Tier V, standard tactics | 4.7% | 14.3% | 30.0% |
| Standard, Tier V, Super and four Heavy | 100% | 100% | 100% |
| Death Mark, Tier IV, standard tactics | 6.1% | 14.6% | 25.0% |
| Death Mark, Tier V, Super and four Heavy | 72.9% | 82.4% | 91.7% |

## Known issues

- Defeat had no recovery timer until the wait described above. Simulated main heroes lost a median 192 fights, nearly all at Tier III after Level 50.
- Levels 1–20 keep their XP goals but take about 40 minutes longer, because Beskar and Legendary gear no longer drops there.
- Legendary gear is common by Level 26, so Levels 34–50 have few upgrades.
- Exclusive sets are a long chase: the simulated heroes held a median of one piece at 100% completion. Filling both sets was not simulated.
- Prestige Rank 20 needs 810,000,000 XP. No simulated hero went past Rank 2, so later ranks were tested only by setting the rank.

# Phase 10A: combat exploits and endgame balance

The numbers in this section were measured before Phase 10B.

## Rules

**Flee** restores `floor(25% of max HP)`, never above max, in both modes. It sets `restUntil = now + 15 s`, and no patrol fight can start until then. Travel, reloads and visiting the hub do not clear the timer. Scouting still works. The 10-second enemy-type lock remains, though the 15-second recovery now outlasts it. Leaving a fight by travelling counts as Flee.

**Mos Eisley Spaceport** restores full HP on arrival and resets Heat. Other travel restores nothing.

**Tier floors.** The usual Heat-based roll still applies, then `tier = max(floor, roll)`. The engine also refuses a target below the floor.

| Location | Standard | Death Mark |
| --- | --- | --- |
| Tatooine, sites with no LP cost, and the Ravine | I | I |
| Tatooine, LP-gated Dune Sea sites | I | II |
| Nar Shaddaa | I | III |
| Corellia | II | III |
| Bespin | II | IV |
| Mandalore | III | IV |
| Level 99 zones | III | IV |

Level 99 zones are Coruscant 1313, The Maw, Jabba's Underworld and Krayt Graveyard.

**Ambush.** Above 50% Heat, engaging a target has an 8% chance to swap it for one a tier above the floor, up to Tier V. Boss patrols and targets already at that tier are never swapped.

**Tier multipliers.** HP is now 1 / 1.7 / 2.8 / 4.2 / 6.0 (IV was 4.5, V was 7.5). Attack is now 1 / 1.45 / 2 / 2.55 / 3.1 (IV was 2.75, V was 3.8). Rewards and class stats are unchanged.

**Sector clears.** Each of the six endgame sectors needs 5 wins, 2 Tier IV kills and 1 Tier V kill. Elite kills count toward the five wins. Tier IV and Tier V quotas do not overlap. Game Progress uses this rule.

**World Boss.** A hero qualifies at 2% of boss HP (12,000 damage) or 25 attacks. XP and Credits still arrive with every attack. Beskar, Contraband and Triumph credit need qualification, and anything held back is paid once on qualifying. The contribution cap below Level 20 rose from 2,500 / 10,000 to 12,000, because a hero could otherwise hit the cap before qualifying.

## Save migration

Save keys and `version: 7` are unchanged. New hero fields are `restUntil`, `elites`, `grandfathered` and `raid.hits`. A hero without `elites` is migrated once on load:

- Sectors already cleared under the five-win rule are listed in `grandfathered` and stay cleared.
- A World Boss event that ended before the upgrade keeps its Triumph credit. An event in progress must qualify under the new rule.
- Every other field is kept. The previous save is still copied to `syndicate-account-v7-previous`.

## Results

See [phase10-audit](phase10-audit/README.md) for method, limits and raw data.

Tier IV and V win rates, Level 99 heroes with final gear, normal Heat, identical builds before and after:

| Standard hero | Before | After |
| --- | --- | --- |
| Tier IV, standard tactics | 67.4% | 79.3% |
| Tier V, standard tactics | 0.2% | 13.8% |
| Tier V, repeated Take Cover | 0.5% | 18.1% |
| Tier V, Super without Heavy | 4.6% | 30.1% |
| Tier V, Super and four Heavy | 98.0% | 100.0% |

| Death Mark hero | Before | After |
| --- | --- | --- |
| Tier IV, standard tactics | 6.6% | 13.4% |
| Tier IV, Super and four Heavy | 93.6% | 96.0% |
| Tier V, Super and four Heavy | 53.5% | 78.3% |

All 100 simulated accounts reached 100% with no softlock. Median account time was 30.91 hours.

## Known issues

- Defeat cost nothing in this phase: full HP, a free trip to Mos Eisley and no recovery timer. A 15-second wait was added later. Six control accounts that attacked random targets finished no slower than careful ones, despite hundreds of deaths.
- A hub trip heals more than Flee and takes less than the 15-second timer. The simulated heroes made about 1,950 (Standard) and 3,400 (Death Mark) trips.
- Tier V with standard tactics is still below the original brief's 25–55% target. The Phase 10A multipliers were used as given.
- One strong Super can pass 2% of the World Boss, so a geared hero can qualify in a single tap.
- Red gear at Level 4, quick Syndicate ranks and short playtime were addressed in Phase 10B. Currency was addressed in Phase 10C.

## Test commands

From `sites/syndicate` with Node 24:

```sh
npm ci
node --test *.test.mjs qa65/*.test.mjs
npm run build
npx vite preview --port 3000 --host 127.0.0.1
node phase10a-mobile.mjs path/to/save-from-before-phase-10a.json
node phase10b-mobile.mjs path/to/save-from-before-phase-10b.json
node phase10c-mobile.mjs path/to/save-from-before-phase-10c.json
```
