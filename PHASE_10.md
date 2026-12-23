# Phase 10A: combat exploits and endgame balance

Status: implemented in `sites/syndicate/`. The rest of Phase 10 (rarities, Prestige, economy, Syndicate ranks, XP pacing) has not been started. The live ChatGPT Sites deployment is unchanged until someone publishes a build there.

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

- Defeat costs nothing: full HP, a free trip to Mos Eisley and no recovery timer. Six control accounts that attacked random targets finished no slower than careful ones, despite hundreds of deaths.
- A hub trip heals more than Flee and takes less than the 15-second timer. The simulated heroes made about 1,950 (Standard) and 3,400 (Death Mark) trips.
- Tier V with standard tactics is still below the original brief's 25–55% target. The Phase 10A multipliers were used as given.
- One strong Super can pass 2% of the World Boss, so a geared hero can qualify in a single tap.
- Red gear still arrives at about Level 4, Syndicates and currency are unchanged, and total playtime is well under 60 hours. Those belong to the unstarted parts of Phase 10.

## Test commands

From `sites/syndicate` with Node 24:

```sh
npm ci
node --test *.test.mjs qa65/*.test.mjs
npm run build
npx vite preview --port 3000 --host 127.0.0.1
node phase10a-mobile.mjs path/to/save-from-before-phase-10a.json
```
