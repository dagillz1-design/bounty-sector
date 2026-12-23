import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true });
  p.setDefaultTimeout(4000);
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:4173");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    await document.fonts.ready;
  });
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [430, 932],
    [900, 900],
  ]) {
    await p.setViewportSize({ width, height });
    console.log(width, await p.locator(".create").boundingBox());
    assert(
      await p.evaluate(() =>
        ["body", "main", "footer", "header"].every((s) => {
          let e = document.querySelector(s);
          return e.scrollWidth <= e.clientWidth;
        }),
      ),
    );
    if (width === 390) await p.screenshot({ path: "/tmp/mobile.png" });
  }
  await p.setViewportSize({ width: 360, height: 740 });
  const click = (t) => p.getByText(t, { exact: true }).click();
  await click("Create Hero");
  const tap = async (text) => p.getByText(text, { exact: true }).tap();
  for (const width of [320, 360, 390, 430, 900]) {
    await p.setViewportSize({ width, height: 844 });
    const fit = async () =>
      assert(
        await p.locator("main").evaluate((e) => e.scrollWidth <= e.clientWidth),
      );
    await fit();
    if (width === 390) await p.screenshot({ path: "/tmp/hub.png" });
    await tap("Tatooine : Mos Eisley : Spaceport");
    await tap("Dune Sea");
    await fit();
    assert.equal(await p.locator(".map button:disabled").count(), 16);
    await p.getByLabel("Back").tap();
  }
  await p.setViewportSize({ width: 360, height: 740 });
  for (const name of [
    "The Slicer",
    "Game Progress",
    "Go to My Inventory",
    "Go to Dossiers",
  ]) {
    await tap(name);
    if (name === "Game Progress") await tap("Close");
    else await p.getByLabel("Back").tap();
  }
  await tap("Go somewhere else & Patrol");
  await p.getByRole("button", { name: "Tatooine" }).tap();
  await tap("Dune Sea");
  await tap("Beggar's Canyon");
  await p.getByText("Look around…").tap();
  const target = await p.locator(".target").first().innerText();
  await p.locator(".target").first().tap();
  assert(
    await p
      .locator(".mine .meter div")
      .evaluateAll(
        (els) =>
          els.length === 2 &&
          els.every((e) => e.offsetHeight > 0 && e.offsetWidth > 0),
      ),
  );
  const selected = await p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("syndicate-account-v7")).state.heroes[0]
        .enemy,
  );
  assert(
    target.includes(selected.name) && target.includes(String(selected.hp)),
  );
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    assert(
      await p.locator("main").evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    if (width === 390) await p.screenshot({ path: "/tmp/fight.png" });
  }
  await p.locator(".controls button").first().tap();
  await tap("Comms");
  await p.locator(".drawer").getByText(/XP/).waitFor();
  await p.getByLabel("Close Comms").tap();
  await p.reload();
  await tap("Take Cover");
  await tap("Flee");
  await p.getByText(/blocked ·/).waitFor();
  await tap("Home");
  for (let i = 6; i > 0; i--) {
    await tap("Scan this sector (" + i + " Left)");
    await p
      .locator(".market .row")
      .nth(i % 2)
      .tap();
    await p.getByRole("status").waitFor();
    await tap("Close");
  }
  await tap("Tatooine : Dune Sea : Beggar's Canyon");
  assert.equal(
    await p
      .locator('.map button[aria-current] [aria-label="Scans available"]')
      .count(),
    0,
  );
  await tap("Home");
  await tap("Create a Hero");
  await p.getByRole("button", { name: /Smuggler/ }).click();
  await p.getByLabel("Species").selectOption("Chiss");
  await p.getByRole("switch").click();
  await click("Create Hero");
  await tap("Chiss Smuggler 1");
  await tap("Hero roster");
  await p.getByText("Human Bounty Hunter").click();
  await p.context().setOffline(true);
  await p.reload();
  await tap("Tatooine : Dune Sea : Beggar's Canyon");
  await tap("Mos Eisley");
  await tap("Spaceport");
  await tap("Human Bounty Hunter 1");
  await tap("Hero roster");
  await p.getByText("Chiss Smuggler").waitFor();
  assert.equal(await p.locator(".row").first().locator("svg").count(), 1);
  await click("Comms");
  await p.getByText(/with a Death Mark/).waitFor();
  const seed = async (version, fields) => {
    await p.evaluate(
      ([version, fields]) => {
        localStorage.removeItem("syndicate-account-v7");
        localStorage.setItem(
          "syndicate-account",
          JSON.stringify({
            version,
            state: {
              heroes: [
                {
                  id: 1,
                  level: 1,
                  xp: 0,
                  role: "Enforcer",
                  species: "Chiss",
                  marked: false,
                  ...fields,
                },
              ],
              active: 1,
            },
          }),
        );
      },
      [version, fields],
    );
    await p.reload();
  };
  await seed(1, {});
  await p.getByText("105 HP").waitFor();
  const saved = await p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("syndicate-account-v7")).state.heroes[0],
  );
  await seed(3, {
    ...saved,
    level: 5,
    inventory: ["Training blaster"],
    credits: 1000,
    contraband: 3,
  });
  await p.setViewportSize({ width: 320, height: 640 });
  await tap("Shipwright");
  await tap("250 Cr");
  await tap("Change Location ›");
  assert(await p.getByRole("button", { name: /Nar Shaddaa/ }).isEnabled());
  assert(await p.getByRole("button", { name: /Corellia/ }).isDisabled());
  await tap("Home");
  await tap("The Slicer");
  await p.getByRole("button", { name: "Decode", exact: true }).first().tap();
  await tap("Decode all");
  await tap("My Inventory");
  assert.equal(await p.locator("summary").count(), 4);
  await p.locator("summary").first().tap();
  await p.getByRole("button", { name: "Equip", exact: true }).tap();
  await p.getByRole("button", { name: "Lock", exact: true }).tap();
  await p.reload();
  await tap("Go to My Inventory");
  await p.locator("summary").first().tap();
  await p.getByText("Unlock", { exact: true }).waitFor();
  assert(await p.getByRole("button", { name: /Sell/ }).first().isDisabled());
  assert(
    await p.locator("main").evaluate((e) => e.scrollWidth <= e.clientWidth),
  );
  await p.screenshot({ path: "/tmp/gear.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await seed(2, {
    ...saved,
    level: 5,
    inventory: ["Starship", "Sand-Filter"],
    lp: 75,
  });
  await tap("Tatooine : Mos Eisley : Spaceport");
  await tap("Dune Sea");
  assert.equal(await p.locator(".map button:disabled").count(), 10);
  await tap("Tusken Camp");
  await tap("Home");
  await tap("Tatooine : Dune Sea : Tusken Camp");
  await tap("Bespin");
  await tap("Spaceport");
  await tap("Home");
  await p.getByText("Bespin : Landing Zone : Spaceport").waitFor();
  await p.locator(".hub .create").first().tap();
  await p.locator(".start").tap();
  await p.locator(".ultimate").tap();
  await p.locator("button.panel").tap();
  await p.getByText(/Heavy Gunner/).tap();
  await tap("Resume combat");
  assert(await p.locator(".ultimate").isDisabled());
  await p.locator(".controls button").nth(1).tap();
  if (await p.locator(".start").count()) await p.locator(".start").tap();
  await p.locator(".controls button").nth(2).tap();
  console.log("passed");
} finally {
  await browser.close();
}
