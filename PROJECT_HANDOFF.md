# Project handoff

- Authoritative source: `sites/syndicate/`. The root copy was not changed in Phase 10 and is behind.
- Branch: `phase-10-progression-overhaul`, targeting `main`.
- Done: Phases 10A, 10B and 10C. Rules, results and known issues are in [PHASE_10.md](PHASE_10.md).
- Not started: later phases.
- Publishing: the live game is on ChatGPT Sites. A push or merge does not update it.
- Keep `syndicate-account-v7`, `syndicate-account-v7-previous` and `outer-rim-intro` unchanged.
- `maxout-audit/` is the baseline before Phase 10A. `phase10-audit/` holds the 10A runs `phase10-audit/10b/` the 10B runs and `phase10-audit/10c/` the 10C runs.
- Older browser scripts expect Chromium at `/usr/bin/chromium` and most expect the game on port 3000.

## Holo-Net Update

- Branch `claude/project-thread-bfa41v`, built on the Phase 10 branch.
- Account data lives in `state.profile` inside the existing save key. Saves without it are enlisted on load, and a damaged profile never blocks the heroes. `src/profile.ts` holds the rules.
- `totalBattles` starts from wins plus defeats on older saves, because earlier versions never counted fights that ended in Flee.
- The login streak uses the player's local calendar day. The Level 20 Daily Rewards check-in is separate, per hero and on UTC.
- Crew and leaderboard screens use the `GameBackendService` interface. Only the local version exists, so Most Wanted ranks the player's heroes against simulated rivals.
- `src/brand.ts` sets the drawer emblem and wordmark. It uses `public/bounty-sector.svg`, since the repository has no `logo-emblem.png`.
- Rules checks: `node --test holonet.test.mjs`. Browser checks: `node holonet-mobile.mjs path/to/save-from-before-this-update.json`.
- `qa65/save-stress.mjs` still stops at its mailbox timing step, which looks for a World Boss button class removed in an earlier phase.

## Contraband Catalog

- Branch `claude/project-thread-q4rlrn`, built on the Holo-Net branch.
- `src/data/lootCatalog.ts` holds the 150 items and `iconOf`, which maps any gear to a silhouette, including gear from before the catalog. `src/codex.ts` (previously `src/lootCatalog.ts`) lists everything for the Rim Database.
- Items are matched by name, so renaming a catalog item changes the icon and signature of gear players already own.
- `src/components/ItemIcon.tsx` and `ContrabandIcon.tsx` draw everything as inline SVG on a 48 × 48 grid.
- Quartermaster claims use `rewardKey`. Keys 0 to 8 are the original stock and 9 to 14 the new exclusives. Earlier builds reject a save that holds a key above 8.
- `store.drops` holds what the last action added. It is never saved.
- Rules checks: `node --test lootcatalog.test.mjs`. Browser checks: `node icons-mobile.mjs`.
