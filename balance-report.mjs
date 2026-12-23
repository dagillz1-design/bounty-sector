import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = (file) =>
  readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((row) => row.split(","));
const samples = read("balance.csv"),
  straight = read("patrols.csv"),
  cover = read("cover-patrols.csv");
const output = [
  `# Phase 4 combat audit

Run each command in order using Node 24.

1. \`node balance.mjs\`
2. \`COVER=1 node balance.mjs\`
3. \`node balance-report.mjs\`

Both simulations use the production combat engine and a fixed random seed. Each uses 100 runs per class, strategy and mode. Each hero farms Moisture Farms, branching to every zone at first eligibility. The simulation buys ships in order as funds permit and earns Dossier bonuses. It leaves gear, stims and bikes unequipped. Saving for ships on this route can outpace Bespin and Mandalore difficulty. Each branch tests 20 consecutive encounters with HP, ammunition, boss cadence and XP carried forward, starting at zero Heat. Separate isolated samples use full health and shields at zero or maximum Heat, with boss status forced separately. Each simulation records 456,000 consecutive fights and 91,200 isolated fights. Neither uses Supers, fleeing or manual target selection.

The first two metrics use full-health Standard heroes with primary attacks at zero Heat. Counts include attacks until victory or defeat. Loss rates use mixed weapons in consecutive fights. Heroes prioritize rockets against bosses or tier III and above and ion against shields and droids. The cover strategy also takes cover when available below 72% HP, including during leveling. The two runs are independent, not identical encounters.

| Zone | Regular attacks | Boss attacks | Standard loss | Standard with cover | Death Mark loss | Death Mark with cover |
|---|---:|---:|---:|---:|---:|---:|`,
];
for (const zone of new Set(samples.map((r) => r[0]))) {
  const values = samples
    .filter(
      (r) =>
        r[0] === zone &&
        r[1] === "Primary" &&
        r[2] === "Standard" &&
        r[3] === "All" &&
        r[4] === "0",
    )
    .map((r) => r[10]);
  for (const mode of ["Standard", "Death Mark"])
    for (const data of [straight, cover]) {
      const group = data.filter(
        (r) => r[0] === zone && r[1] === "Mixed" && r[2] === mode,
      );
      assert.equal(
        group.reduce((n, r) => n + Number(r[4]), 0),
        6000,
      );
      values.push(
        (group.reduce((n, r) => n + Number(r[5]), 0) / 60).toFixed(2) + "%",
      );
    }
  output.push("| " + [zone, ...values].join(" | ") + " |");
}
output.push(
  "\nStandard remains forgiving with consistent cover. Death Mark severely punishes missed cover opportunities in the two level-99 zones. These results reflect scripted tactics, not live player telemetry. Existing high-level heroes can still farm older zones. Check fully geared builds separately.",
);
writeFileSync("BALANCE.md", output.join("\n") + "\n");
