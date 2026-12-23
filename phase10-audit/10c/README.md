# Phase 10C audit

Run with Node 24 against `sites/syndicate/src`.

- `accounts.jsonl` holds seeds 1–100 of `../accounts.mjs`. The bot now scraps gear and spends on modules, upgrades, infusion, missing Red slots and, at Level 99, cosmetics. `accounts.csv` is a flat copy with income and spending.
- `control-no-spending.jsonl` holds seeds 1–6 with `SPEND=off`.
- `elite-invested.csv` holds isolated fights with the final heroes of seeds 1–6. `elite-plain.csv` repeats them with modules and upgrades removed (`PLAIN=1`).
- `migrate.mjs dir` loads a folder of Phase 10B saves and checks that every value is kept.
- `python3 report.py` rebuilds the CSV and prints `summary.txt`.

The committed runs were produced at commit fa40b88, before the 15-second wait after defeat.

These are optimized bots on a virtual clock: 300 ms per action plus cooldowns, 900 ms per search and 2.3 s per trip. Active hours are estimates, and people will be slower. The bot does not buy from the Quartermaster or craft consumables.
