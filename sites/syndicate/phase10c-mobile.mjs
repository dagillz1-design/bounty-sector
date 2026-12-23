// Usage: node phase10c-mobile.mjs old-save.json (written before Phase 10C)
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
    p.on("dialog", (d) => d.accept());
    const tap = (t) => p.getByText(t, { exact: true }).first().tap();
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage[k]).state.heroes[0], k);
    const fit = async (name) => {
      assert(
        await p.evaluate(
          () => document.querySelector("main").scrollWidth <= innerWidth,
        ),
        name + " overflows at " + width,
      );
      if (shots) await p.screenshot({ path: `${shots}/${name}-${width}.png` });
    };
    const home = () => p.getByRole("button", { name: "Home" }).last().tap();
    const deal = (name) =>
      p
        .locator(".deal", { has: p.getByText(new RegExp("^" + name)) })
        .locator("button");
    await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
    await p.goto(url);
    await p.evaluate(
      ([k, s]) => {
        const h = s.state.heroes[0];
        s.state.active = 1;
        Object.assign(h, {
          place: { planet: 0, region: 0, site: 0 },
          enemy: null,
          credits: 20000000,
          lp: 300000,
          beskar: 900,
          salvage: 900,
        });
        localStorage[k] = JSON.stringify(s);
      },
      [k, old],
    );
    await p.reload();

    // Hangar.
    await tap("Shipwright");
    const install = p.getByRole("button", { name: /^Install/ });
    assert.equal(await install.count(), 4);
    await fit("hangar");
    for (let i = 0; i < 4; i++) await install.nth(i).tap();
    await p.getByText("Now · +2% Max HP").waitFor();
    let h = await read();
    assert.deepEqual(h.modules, [1, 1, 1, 1]);
    assert.equal(h.credits, 20000000 - 4 * 5000);
    assert.equal(h.lpSpent, 2000);
    await fit("hangar-installed");

    // Quartermaster and a reset chip.
    await home();
    await tap("Nav-Data Quartermaster");
    await fit("quartermaster-lp");
    await deal("Beskar Cache").tap();
    await deal("Sector Scan reset chip").tap();
    await deal("Boss Hunter stim").tap();
    await p.getByText(/Boss Hunter stim · 15 min/).waitFor();
    h = await read();
    assert.equal(h.lp, 300000 - 2000 - 51000);
    assert.equal(h.chips, 1);
    await home();
    await p.getByText(/^Scan this sector/).tap();
    await p.getByText(/Use reset chip/).tap();
    await p.getByText(/Scan again · 6 left/).tap();
    await p.getByText(/Deep signals pay/).waitFor();
    await fit("deep-scan");

    // Fabricator.
    await home();
    await tap("Fabricator");
    await fit("fabricator");
    await deal("Bacta Reserve").tap();
    await deal("Helmet schematic").tap();
    h = await read();
    assert.equal(h.bacta, 1);
    const forged = h.gear.concat(h.mail).find((g) => g.id === h.serial);
    assert.equal(forged.slot, 4);
    assert.equal(forged.tier, 4);

    // Titles and emblems.
    await home();
    await tap("Limited Emblems");
    await fit("emblems");
    await deal("Rim Magnate").tap();
    await deal("Kyber Crown").tap();
    await p
      .getByRole("button", { name: "Remove", exact: true })
      .nth(1)
      .waitFor();
    await home();
    await p.getByText("Rim Magnate", { exact: true }).waitFor();
    await p.getByText(/♛/).first().waitFor();
    await fit("hub-title");

    // Gear upgrade on the item page.
    await p.getByText("Go to My Inventory", { exact: true }).tap();
    await p.getByRole("button", { name: "Unlock" }).count();
    const item = p.locator("details.stock", { hasText: "✓ Equipped" }).first();
    await item.locator("summary").tap();
    const unlock = item.getByRole("button", { name: "Unlock", exact: true });
    if (await unlock.count()) await unlock.tap();
    const go = item.getByRole("button", { name: /^Upgrade ·/ });
    for (let i = 0; i < 10; i++) await go.tap();
    await item.getByText("Fully upgraded").waitFor();
    await item.getByText("Fully upgraded").scrollIntoViewIfNeeded();
    await fit("upgraded");
    h = await read();
    assert.equal(h.gear.filter((g) => g.plus === 10).length, 1);

    // Everything survives a reload.
    await p.reload();
    await p.getByText("Rim Magnate", { exact: true }).waitFor();
    assert.deepEqual(await read(), h);
    assert.deepEqual(errors, []);
    console.log(width + " × " + height + " passed");
    await p.close();
  }
} finally {
  await browser.close();
}
