# Phase 10B audit

Run with Node 24 against `sites/syndicate/src`.

- `accounts.jsonl` holds seeds 1–100 of `../accounts.mjs`: a Standard hero to 100% and a same-class Death Mark hero to Level 50. The script also asserts that no hero ever holds gear above its rarity gate. `accounts.csv` is a flat copy.
- `elite-prestige-0.csv`, `-10` and `-20` are isolated fights with the final heroes of seeds 1–6 at that Prestige rank: `PRESTIGE=n node ../elite.mjs saves-dir 6`.
- `migrate.mjs dir` loads a folder of saves from before Phase 10B and checks what changed.
- `python3 report.py` rebuilds the CSV and prints `summary.txt`.

These are optimized bots on a virtual clock: 300 ms per action plus cooldowns, 900 ms per search and 2.3 s per trip. Active hours are estimates, and people will be slower. Prestige beyond Rank 2 and collecting full exclusive sets were not simulated.
