# Max-out retest after PRs 1, 2 and 3

100 fresh accounts played to 100% on main at 337297f, compared with the original stress test (`maxout-audit`) and the Phase 10C run (`../10c`). Game code is unchanged. Full tables are in `summary.txt`, one row per account in `accounts.csv`.

Medians per account:

|                                    | Original  | Phase 10C | New version |
| ---------------------------------- | --------- | --------- | ----------- |
| Accounts at 100%                   | 100       | 100       | 100         |
| Hours, whole account               | 27.4      | 76.8      | 76.1        |
| Main hero to Level 99, hours       | 16.1      | 39.2      | 38.4        |
| Death Mark hero to Level 50, hours | 9.3       | 34.6      | 34.3        |
| First Red Beskar, main hero        | Level 4   | Level 51  | Level 51    |
| All Syndicates at Rank 10          | Level 24  | Level 65  | Level 66    |
| Credits left, main hero            | 9,611,926 | 821,332   | 698,906     |
| LP left, main hero                 | 642,845   | 872,292   | 104,466     |
| Main hero defeats                  | 0         | 96.5      | 5           |

## What still needs work

1. **Bacta Reserve removes the danger.** It costs 40,000 Credits, about 2.5 minutes of income between Levels 68 and 90. The median main hero used 58. On the same 12 seeds, median defeats were 2.5 with crafted consumables and 81 without.
2. **Late levels are short on better gear.** The median main hero went 4 hours without a stronger item or infusion before Level 99. 19 of 100 went 6 hours or more, and the worst case was 11.2. Levels 81 to 98 brought a median of 4 improvements.
3. **Level 99 exclusives run out quickly.** 12 heroes kept hunting and all found every one of the 18 within 3.5 to 5.8 hours of reaching Level 99 (median 4.4). `PHASE_10.md` calls the sets a long chase, which this disproves.
4. **Daily rewards are too small to notice.** Holo-Mail paid the main hero a median 26,750 Credits, 0.1% of its income.
5. **Reckless play is still free outside Death Mark.** Six accounts that attacked anything and never fled lost a median 818 main-hero fights and still finished in 41.1 hours, against 42.0 for careful play on the same seeds. In Death Mark it cost 5 hours, 38.2 against 33.1.
6. **Level 99 pace is 2.4 times Phase 10A, not 3 times.** This is a known choice and has not changed.

## Groups

- `accounts.jsonl`: seeds 1–100, a Standard hero to 100% and a Death Mark hero to Level 50. The player now also claims Holo-Mail, runs a crew, shops at the Nav-Data Quartermaster, crafts consumables, uses reset chips and collects Rank 10 exclusives.
- `control-10c-player.jsonl`: seeds 1–24 with the unchanged 10C player (`PLAYER=10c`). Median 75.6 hours against 76.9 in 10C, so PRs 2 and 3 barely moved the pace.
- `control-no-crafting.jsonl`: seeds 1–12 with `CRAFT=off`.
- `control-random.jsonl`: seeds 1–6 with `PLAYER=10c STRATEGY=random`.
- `control-no-spending.jsonl`: seeds 1–6 with `PLAYER=10c SPEND=off`.
- `collection.jsonl`: seeds 1–12 with `CHASE=20`, main hero only, hunting exclusives after completion.
- `elite.csv` and `elite-crafted.csv`: isolated fights with the final heroes of seeds 1–6, without consumables and with `CRAFTED=1`. 180,000 fights each.
- `browser.mjs`: opens finished saves at phone size, visits eight screens and reloads. Seeds 1–3 passed.

`python3 report.py` rebuilds the CSV and prints `summary.txt`.

## Limits

- These are bots on a virtual clock: 300 ms per action plus cooldowns, 900 ms per search, 2.3 s per trip. People will be slower.
- The original audit used a different, simpler bot. Differences from it reflect the rules and the bot together. The elite table uses one script for all versions.
- The 15-second wait after defeat was not in the Phase 10C runs.
- The LP improvement comes from the player now visiting the Quartermaster, which already existed in 10C.
- The bot keeps upgraded Red gear over new exclusives, so whether a full set is worth wearing was not tested. It never bought Rare or Legendary Caches. The highest Prestige reached was Rank 7, so the 20% bonus cap was not reached.
