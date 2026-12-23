# Phase 4 combat audit

Run each command in order using Node 24.

1. `node balance.mjs`
2. `COVER=1 node balance.mjs`
3. `node balance-report.mjs`

Both simulations use the production combat engine and a fixed random seed. Each uses 100 runs per class, strategy and mode. Each hero farms Moisture Farms, branching to every zone at first eligibility. The simulation buys ships in order as funds permit and earns Dossier bonuses. It leaves gear, stims and bikes unequipped. Saving for ships on this route can outpace Bespin and Mandalore difficulty. Each branch tests 20 consecutive encounters with HP, ammunition, boss cadence and XP carried forward, starting at zero Heat. Separate isolated samples use full health and shields at zero or maximum Heat, with boss status forced separately. Each simulation records 456,000 consecutive fights and 91,200 isolated fights. Neither uses Supers, fleeing or manual target selection.

The first two metrics use full-health Standard heroes with primary attacks at zero Heat. Counts include attacks until victory or defeat. Loss rates use mixed weapons in consecutive fights. Heroes prioritize rockets against bosses or tier III and above and ion against shields and droids. The cover strategy also takes cover when available below 72% HP, including during leveling. The two runs are independent, not identical encounters.

| Zone | Regular attacks | Boss attacks | Standard loss | Standard with cover | Death Mark loss | Death Mark with cover |
|---|---:|---:|---:|---:|---:|---:|
| Moisture Farms | 5.07 | 24.1 | 0.00% | 0.00% | 2.98% | 0.00% |
| Sandcrawler Wreck | 6.1 | 24.08 | 0.00% | 0.00% | 2.97% | 0.03% |
| Beggar's Canyon | 6.57 | 24.04 | 0.00% | 0.00% | 2.87% | 0.00% |
| The Docks | 6.82 | 24.26 | 0.00% | 0.00% | 3.18% | 0.03% |
| Anchorhead Outskirts | 7.44 | 24.01 | 0.00% | 0.00% | 3.77% | 0.02% |
| Tusken Camp | 7.16 | 21.87 | 0.00% | 0.00% | 11.10% | 0.07% |
| Forgotten Ridge | 7.42 | 22.21 | 0.02% | 0.00% | 17.05% | 0.25% |
| Sky Bridge | 7.37 | 21.81 | 0.00% | 0.00% | 16.85% | 0.10% |
| Droid Rustyards | 7.07 | 21.89 | 0.00% | 0.00% | 18.53% | 0.38% |
| Spice Refinery | 7.83 | 23.03 | 0.02% | 0.00% | 23.98% | 0.72% |
| Sarlacc Pit | 7.84 | 23.32 | 0.43% | 0.00% | 34.58% | 1.97% |
| Jabba's Palace | 8.12 | 23.93 | 3.10% | 0.00% | 40.23% | 3.87% |
| Jundland Deep | 7.49 | 22.65 | 0.00% | 0.00% | 6.25% | 0.02% |
| Jabba's Underworld | 8.22 | 24.65 | 7.80% | 0.00% | 53.57% | 6.30% |
| Krayt Graveyard | 8.83 | 26.55 | 9.78% | 0.00% | 56.58% | 8.38% |
| Nar Shaddaa | 8.02 | 23.77 | 0.00% | 0.00% | 14.13% | 0.07% |
| Corellia | 7.91 | 23.66 | 0.00% | 0.00% | 13.65% | 0.12% |
| Bespin | 5.55 | 15.45 | 0.00% | 0.00% | 6.47% | 0.00% |
| Mandalore | 4.02 | 11.3 | 0.00% | 0.00% | 0.07% | 0.00% |

Standard remains forgiving with consistent cover. Death Mark severely punishes missed cover opportunities in the two level-99 zones. These results reflect scripted tactics, not live player telemetry. Existing high-level heroes can still farm older zones. Check fully geared builds separately.
