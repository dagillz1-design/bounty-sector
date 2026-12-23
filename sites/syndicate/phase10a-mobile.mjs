// Usage: node phase10a-mobile.mjs old-save.json (a save written before Phase 10A)
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const old = JSON.parse(readFileSync(process.argv[2], "utf8"));
const url = process.env.TEST_URL || "http://127.0.0.1:3000/";
const shots = process.env.SHOTS;
const k = "syndicate-account-v7";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const tap = (t) => p.getByText(t, { exact: true }).first().tap();
    const read = () => p.evaluate((k) => JSON.parse(localStorage[k]).state, k);
    const fit = async (name) => {
      assert(
        await p.evaluate(
          () => document.querySelector("main").scrollWidth <= innerWidth,
        ),
        name + " overflows at " + width,
      );
      if (shots) await p.screenshot({ path: `${shots}/${name}-${width}.png` });
    };
    // Change the first hero, then boot from storage as a returning player.
    const edit = async (fields) => {
      await p.evaluate(
        ([k, f]) => {
          const s = JSON.parse(localStorage[k]);
          Object.assign(s.state.heroes[0], f);
          localStorage[k] = JSON.stringify(s);
        },
        [k, fields],
      );
      await p.reload();
    };
    await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
    await p.goto(url);
    await p.evaluate(
      ([k, s]) => (localStorage[k] = JSON.stringify(s)),
      [k, old],
    );
    await p.reload();
    await p.getByText("100.00%", { exact: true }).waitFor();
    await p.waitForFunction(
      (k) => JSON.parse(localStorage[k]).state.heroes.every((h) => h.elites),
      k,
    );
    const state = await read();
    // Phase 10B rescales level, XP and reputation. phase10b-mobile checks those.
    old.state.heroes.forEach((h, i) => {
      for (const [key, v] of Object.entries(h))
        if (!["raid", "victories", "level", "xp", "rep"].includes(key))
          // Phase 10C adds three timers to boosts.
          assert.deepEqual(
            state.heroes[i][key],
            key === "boosts" ? { Boss: 0, Attack: 0, Loot: 0, ...v } : v,
            key,
          );
    });
    assert.deepEqual(
      await p.evaluate((k) => JSON.parse(localStorage[k + "-previous"]), k),
      old,
    );
    await p.reload();
    await p.getByText("100.00%", { exact: true }).waitFor();
    assert.deepEqual(await read(), state);
    await tap("Game Progress");
    await p.getByText(/Tier IV 12 \/ 12/).waitFor();
    await fit("progress");
    await tap("Close");

    // Flee: +25%, recovery countdown, then a hub visit restores everything.
    const ruins = { planet: 4, region: 0, site: 0 };
    const enemy = {
      name: "Shadow Droid",
      tier: 4,
      boss: false,
      hp: 9000,
      max: 9000,
      shield: 50,
      shieldMax: 50,
      guard: 0,
      power: 10,
    };
    await edit({ place: ruins, hp: 500, heat: 60, wins: 1, enemy, active: 1 });
    await p.locator(".hub .create, .controls").first().waitFor();
    if (!(await p.locator(".controls").count())) await tap("Resume combat");
    await p.getByText("+25% HP · 15s rest").waitFor();
    await fit("combat");
    await p.locator(".flee").tap();
    const fled = (await read()).heroes[0];
    assert(fled.hp > 500 && fled.hp < 1200, "flee healed to " + fled.hp);
    await p.getByText(/next patrol in \d+s/).waitFor();
    await p.getByText(/Tier III\+/).waitFor();
    await p.getByText(/Ambushes possible/).waitFor();
    assert(await p.locator(".start").isDisabled());
    assert(await p.locator(".target").first().isDisabled());
    assert.equal(
      await p.locator(".target .rank.t2, .target:not(:has(.rank))").count(),
      0,
    );
    await fit("recovering");
    if (width === 360) {
      await p.locator(".start:enabled").waitFor({ timeout: 17000 });
      await p.locator(".start").tap();
      await p.locator(".flee").tap();
    }
    await p.getByText("Go back to Mos Eisley").tap();
    const home = (await read()).heroes[0];
    assert.equal(home.heat, 0);
    assert(home.hp > fled.hp);

    // World Boss header.
    await edit({
      raid: { hour: -1, damage: 0, last: 0, hits: 0 },
      ordnance: 9,
      superAt: 0,
    });
    await p.locator(".event").tap();
    await p.getByText("Participation Qualified: [0% / 2%]").waitFor();
    await p.getByText("Or land 25 attacks · 0 / 25").waitFor();
    await p.getByRole("button", { name: /Attack boss/ }).tap();
    await p.getByText("Or land 25 attacks · 1 / 25").waitFor();
    await fit("raid");
    for (let i = 0; i < 4; i++) {
      await p.waitForTimeout(1150);
      const heavy = p.getByRole("button", { name: /Heavy ·/ });
      if (await heavy.isEnabled()) await heavy.tap();
    }
    await p.getByText(/Participation Qualified: .* ✓/).waitFor();
    await fit("raid-qualified");

    // Open endgame sectors list their quotas.
    await edit({ clears: {}, elites: {}, grandfathered: [] });
    await tap("Go somewhere else & Patrol");
    await p.getByRole("button", { name: /Coruscant/ }).tap();
    await p
      .getByText(/0\/5 wins · Tier IV 0\/2 · Tier V 0\/1/)
      .first()
      .waitFor();
    await fit("sectors");
    assert.deepEqual(errors, []);
    console.log(width + " × " + height + " passed");
    await p.close();
  }
} finally {
  await browser.close();
}
