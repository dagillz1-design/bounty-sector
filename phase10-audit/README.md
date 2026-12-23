# Phase 10A audit

Files in this folder are the Phase 10A results, produced at commit 70ee42d. The scripts have since been updated. Phase 10B results are in [10b](10b/README.md), produced at commit 4cd681c, and Phase 10C results are in [10c](10c/README.md). The 100-account retest after PRs 1 to 3 is in [retest](retest/README.md).

The scripts call the production modules in `sites/syndicate/src` under Node 24.

- `accounts.mjs first last` plays whole accounts: a Standard hero to 100% and a same-class Death Mark hero to Level 50. `accounts.jsonl` holds seeds 1–100, `accounts.csv` a flat copy.
- `STRATEGY=random` engages whatever appears and never flees. `control-random.jsonl` holds seeds 1–6.
- `elite.mjs saves-dir` runs isolated fights with the final heroes of seeds 1–6, written with `SAVES=dir`. Set `SRC` to another revision's `src` to compare. `elite-before.csv` used commit 7f2bf51 and `elite-after.csv` the new rules, 180,000 fights each.
- `python3 report.py` rebuilds the CSV and prints `summary.txt`.

## Limits

These are optimized bots on a virtual clock, not people: 300 ms per action plus cooldowns, 900 ms per search and 2.3 s per trip. Active hours are estimates.

The account bot differs from the one in `maxout-audit`. It picks farming sectors by forecasting fights with the real engine, heals at the hub and qualifies for World Bosses. Differences in hours or deaths between the two audits therefore reflect both the rules and the bot. The elite comparison uses the same builds, tactics and script on both revisions, so its differences come from the rules.

Elite tactics: *primary* uses only the primary weapon. *Standard* has three Special, one Heavy and one Take Cover. *Defensive* repeats Take Cover. *Super only* adds a Super and drops the Heavy. *Prepared* has a Super and four Heavy.

Not covered: the Training Blaster strategy, hand-played sessions, and early or mid-game gear in the isolated elite fights.
