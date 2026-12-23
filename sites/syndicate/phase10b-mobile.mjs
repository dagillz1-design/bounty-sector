// Usage: node phase10b-mobile.mjs old-save.json
// The save needs a hero at Level 99 or above first and one below 99 second,
// both written before Phase 10B.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const old = JSON.parse(readFileSync(process.argv[2], "utf8"));
const url = process.env.TEST_URL || "http://127.0.0.1:3000/";
const shots = process.env.SHOTS;
const k = "syndicate-account-v7";
const goal = (l) => Math.floor(190 * l ** 2.35 + 120 * l);
const [veteran, rookie] = old.state.heroes;
assert(veteran.level >= 99 && rookie.level < 99);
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
    const edit = async (i, fields) => {
      await p.evaluate(
        ([k, i, f]) => {
          const s = JSON.parse(localStorage[k]);
          Object.assign(s.state.heroes[i], f);
          s.state.active = i + 1;
          localStorage[k] = JSON.stringify(s);
        },
        [k, i, fields],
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
    await p.waitForFunction(
      (k) => JSON.parse(localStorage[k]).state.heroes.every((h) => h.pacing),
      k,
    );
    const state = await read();
    const [vet, low] = state.heroes;
    // Level 99 and above: held at 99, the excess paid out as Prestige.
    let owed = veteran.xp;
    for (let l = 99; l < veteran.level; l++) owed += goal(l);
    let earned = vet.rimXp;
    for (let r = 0; r < vet.rimRank; r++) earned += 12e6 + 3e6 * r;
    assert.equal(vet.level, 99);
    assert.equal(vet.xp, 0);
    assert(Math.abs(earned - owed) <= 2, earned + " of " + owed);
    // Below 99: same level and the same share of the bar.
    assert.equal(low.level, rookie.level);
    const bar = 2.85 * goal(rookie.level);
    assert(Math.abs(low.xp / bar - rookie.xp / goal(rookie.level)) < 1e-4);
    old.state.heroes.forEach((h, i) => {
      for (const key of [
        "gear",
        "mail",
        "presets",
        "credits",
        "lp",
        "beskar",
        "marks",
        "boxes",
        "badges",
        "rewards",
        "dossiers",
        "bikes",
        "wins",
        "clears",
      ])
        assert.deepEqual(state.heroes[i][key], h[key], key);
    });
    assert.deepEqual(
      await p.evaluate((k) => JSON.parse(localStorage[k + "-previous"]), k),
      old,
    );
    await p.reload();
    await p.getByText("Create a Hero", { exact: true }).waitFor();
    assert.deepEqual(await read(), state);

    // Badge beside the level on the Hub, in the roster and on Comms.
    await edit(0, { rimRank: 7, rimXp: 100 });
    await p.locator(".prestige-badge").first().waitFor();
    assert.equal(await p.locator(".prestige-badge").first().innerText(), "✦ 7");
    await p.getByText("XP to Prestige 8: 32,999,900").waitFor();
    await fit("hub");
    await p.locator(".prestige-badge").first().tap();
    const panel = p.getByText("Outer Rim Prestige", { exact: true });
    await panel.scrollIntoViewIfNeeded();
    await p.getByText("+7% Max HP · +7% Attack · +7% Rare Drop Rate").waitFor();
    await fit("prestige");
    await tap("Comms");
    await tap("Quick Stats");
    await p.locator(".stats-strip .prestige-badge").waitFor();
    await fit("comms");

    // The Slicer locks boxes above the level gate and keeps them sealed.
    await edit(1, {
      level: 24,
      xp: 0,
      boxes: [0, 0, 1, 1, 1],
      contraband: 3,
      enemy: null,
      place: { planet: 0, region: 0, site: 0 },
    });
    await tap("The Slicer");
    await p.getByText(/Unlocks at Lv 25/).waitFor();
    await p.getByText(/Unlocks at Lv 50/).waitFor();
    await fit("slicer");
    await tap("Decode all");
    await p.waitForFunction(
      (k) => JSON.parse(localStorage[k]).state.heroes[1].contraband === 2,
      k,
    );
    assert.deepEqual((await read()).heroes[1].boxes, [0, 0, 0, 1, 1]);
    assert(await p.getByText("Decode all", { exact: true }).isDisabled());

    // Quartermaster gear names its Level 60 requirement.
    await edit(1, { rewards: [], faction: 0, rep: [44999, 0, 0] });
    await tap("Syndicates");
    await p.getByText("Rank 10 opens at Lv 60").waitFor();
    await fit("syndicates");
    await tap("Quartermaster");
    await p.getByText("Requires rank 3 and Lv 60").waitFor();
    await fit("quartermaster");
    assert.deepEqual(errors, []);
    console.log(width + " × " + height + " passed");
    await p.close();
  }
} finally {
  await browser.close();
}
