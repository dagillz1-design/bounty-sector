import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(4000);
  const tap = (s) => p.getByText(s, { exact: true }).first().tap();
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage["syndicate-account-v7"]));
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto("http://127.0.0.1:3000/");
  await tap("Create Hero");
  const old = await read();
  old.version = 5;
  const h = old.state.heroes[0];
  delete h.presets;
  delete h.salvage;
  h.credits = 1000;
  h.level = 7;
  h.bike = 0;
  h.bikes = [0];
  h.serial = 4;
  h.gear = [2, 4, 1, 0].map((tier, i) => ({
    name: ["Favorite", "Donor", "Green", "White"][i],
    id: i + 1,
    tier,
    locked: false,
    equipped: i === 0,
    value: 20,
    slot: 0,
    perks: Array([2, 2, 4, 6, 8][tier]).fill(["XP", tier + 1]),
  }));
  await p.evaluate((s) => {
    localStorage.removeItem("syndicate-account-v7");
    localStorage["syndicate-account"] = JSON.stringify(s);
  }, old);
  await p.reload();
  await tap("Go to My Inventory");
  assert.equal((await read()).version, 7);
  await tap("Farm");
  await p.getByText("Scrap All Green", { exact: false }).first().tap();
  await p.locator("summary").filter({ hasText: "Favorite" }).tap();
  await tap("2 · XP +3%");
  await tap("Reroll · 100 Cr + 2 parts");
  await p
    .locator("details[open]")
    .getByLabel("Infusion donor")
    .selectOption("2");
  await tap("Infuse · Power 12 → 40 · 760 Cr");
  await tap("Unequip");
  await tap("Boss DPS");
  await tap("Farm");
  const saved = await read(),
    hero = saved.state.heroes[0];
  assert.equal(hero.gear.length, 2);
  assert.equal(hero.credits, 150);
  assert.equal(hero.gear[0].rating, 40);
  assert.equal(hero.gear[0].mod.index, 1);
  assert.equal(hero.gear[0].equipped, true);
  assert.equal(hero.presets[0].bike, 0);
  await p.reload();
  await tap("Go to My Inventory");
  assert.deepEqual(await read(), saved);
  await tap("Manage");
  assert(
    await p.evaluate(() => document.querySelector("main").scrollWidth <= 360),
  );
  await tap("Home");
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  await tap("Import Save");
  await p.locator("textarea").fill(JSON.stringify(saved));
  await tap("Confirm Import");
  await p.locator(".hub").waitFor();
  assert.deepEqual(await read(), saved);
  await p.locator(".event").tap();
  await tap("Boss DPS");
  assert.equal((await read()).state.heroes[0].gear[0].equipped, false);
  await tap("Home");
  await tap("Tatooine : Mos Eisley : Spaceport");
  await tap("Dune Sea");
  await tap("Moisture Farms");
  await tap("Farm");
  assert.equal((await read()).state.heroes[0].gear[0].equipped, true);
  assert.deepEqual(errors, []);
  console.log(
    "Phase 5 migration, workbench taps, reload, import and boss/patrol swaps passed",
  );
} finally {
  await browser.close();
}
