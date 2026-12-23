// Usage: node icons-mobile.mjs (against a running game, TEST_URL to change it)
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.TEST_URL || "http://127.0.0.1:3000/";
const shots = process.env.SHOTS;
const k = "syndicate-account-v7";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
// One item per silhouette, with the longest names and full perk rows.
const samples = [
  ["The Rim-Breaker", 0, 4],
  ["Night-Sister's Whisper Carbine", 0, 3],
  ["Cantina Brawler's Scattergun", 0, 1],
  ["Star-Forge Ion Lance", 1, 4],
  ["Imperial Recon Ion-Sniper", 1, 2],
  ["Falleen Arc-Disruptor", 1, 4],
  ["Mandalore's Wrath", 2, 4],
  ["Mandalorian Wrist-Rocket Pod", 2, 2],
  ["Class-A Thermal Detonator", 2, 2],
  ["Undercity Reckoning", 2, 4, 0],
  ["Patched Bantha-Hide Vest", 3, 0],
  ["Beskar-Zero Sovereign Plate", 3, 4],
  ["Slicer's Apex Neural Crown", 4, 3],
  ["Event Horizon Visor", 4, 4],
  ["Abyssal Maw Rebreather", 4, 4],
  ["Kessel Spice-Runner Cloak", 5, 4],
  ["Guild Master's Bandolier", 5, 2],
  ["Z-6 Mandalorian Jetpack", 5, 3],
];
const stat = [
  "HP",
  "Attack",
  "Defense",
  "Credits",
  "XP",
  "Crit",
  "Evade",
  "HP",
];
const gear = samples.map(([name, slot, tier, set], i) => ({
  id: i + 1,
  name,
  slot,
  tier,
  ...(set === undefined ? {} : { set }),
  perks: stat.slice(0, [2, 2, 4, 6, 8][tier]).map((s) => [s, 15]),
  locked: false,
  equipped: [0, 3, 6, 11, 13, 15].includes(i),
  value: 20,
}));
try {
  const run = async ([width, height]) => {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    p.setDefaultTimeout(6000);
    const errors = [],
      images = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    p.on("request", (r) => {
      if (!r.url().startsWith(url) && !r.url().startsWith("data:"))
        images.push(r.url());
    });
    const tap = (t) => p.getByText(t, { exact: true }).first().tap();
    const home = () => p.getByRole("button", { name: "Home" }).last().tap();
    const read = () =>
      p.evaluate((k) => JSON.parse(localStorage[k]).state.heroes[0], k);
    const edit = async (extra) => {
      await p.evaluate(
        ([k, extra]) => {
          const save = JSON.parse(localStorage[k]);
          Object.assign(save.state.heroes[0], extra);
          localStorage[k] = JSON.stringify(save);
        },
        [k, extra],
      );
      await p.reload();
    };
    const kinds = new Set(),
      crates = new Set();
    // Every icon is a 42px square inside the screen, with its drawing inside it.
    const check = async (name) => {
      const icons = await p.evaluate(() =>
        [...document.querySelectorAll(".item-icon")].map((e) => {
          const r = e.getBoundingClientRect();
          const loose = [...e.querySelectorAll("svg *")].some((s) => {
            const b = s.getBoundingClientRect();
            return (
              b.left < r.left ||
              b.right > r.right ||
              b.top < r.top ||
              b.bottom > r.bottom
            );
          });
          return {
            kind: e.dataset.kind,
            crate: e.dataset.crate,
            ok:
              r.width === 42 &&
              r.height === 42 &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              !loose,
          };
        }),
      );
      assert(icons.length, name + " has icons");
      for (const i of icons) {
        assert(i.ok, `${name} · ${i.kind ?? i.crate} at ${width}`);
        i.kind ? kinds.add(i.kind) : crates.add(i.crate);
      }
      const wide = await p.evaluate(() => {
        const main = document.querySelector("main");
        const bad = [...document.querySelectorAll(".shell *")]
          .filter((e) => !e.closest("dialog:not([open]), svg, .impacts, .rank"))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5);
          })
          .map((e) => e.className || e.tagName);
        if (main.scrollWidth > main.clientWidth) bad.push("main");
        return bad;
      });
      assert.deepEqual(wide, [], name + " overflows at " + width);
      if (shots) await p.screenshot({ path: `${shots}/${name}-${width}.png` });
    };
    await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
    await p.goto(url);
    await p.getByRole("button", { name: "Create Hero" }).tap();
    await p.getByText(/^Welcome/).waitFor();
    await edit({
      level: 99,
      gear,
      serial: 18,
      mail: [{ ...gear[1], id: 18 + 1, equipped: false }],
      serial: 19,
      credits: 5e6,
      lp: 90000,
      beskar: 90,
      salvage: 200,
      marks: 20,
      bikes: [0],
      faction: 1,
      rep: [45000, 45000, 45000],
      boxes: [2, 41, 3, 1, 2],
      contraband: 49,
      inventory: ["Starship"],
    });

    await p.getByText("Go to My Inventory").tap();
    await p.getByRole("heading", { name: "Equipment · 18/36" }).waitFor();
    await check("inventory-top");
    await p
      .getByRole("heading", { name: "Equipment · 18/36" })
      .evaluate((e) => e.scrollIntoView());
    await check("inventory");
    assert.equal(await p.getByText("ENDGAME", { exact: true }).count(), 3);
    assert.equal(await p.getByText("FACTION", { exact: true }).count(), 2);
    await p.locator("summary").first().tap();
    await check("inventory-open");

    // The Slicer: bulk bar, single decode, and the revealed gear.
    await home();
    await tap("The Slicer");
    const bar = p.locator(".bulk-bar button");
    assert.deepEqual(await bar.allInnerTexts(), [
      "White\n2",
      "Green\n41",
      "Blue\n3",
      "Purple\n1",
      "Red\n2",
    ]);
    await check("slicer");
    assert.equal(crates.size, 5);
    await bar.nth(4).tap();
    await p.getByRole("heading", { name: "Decrypted · 2" }).waitFor();
    await check("slicer-red");
    await bar.nth(1).tap();
    await p.getByRole("heading", { name: "Decrypted · 36" }).waitFor();
    assert.deepEqual((await read()).boxes, [2, 5, 3, 1, 0]);
    assert(await p.locator(".bulk-bar button").nth(4).isDisabled());
    await check("slicer-green");
    // Two reds and fourteen greens fit; the rest wait at the Holo-Courier.
    assert.equal((await read()).gear.length, 36);

    for (const shop of [
      "Holo-Courier",
      "Hutt Black Market",
      "Guild Handler",
      "Limited Emblems",
      "Stim / Booster Shop",
      "Jawa Sandcrawler",
      "Shipwright",
      "Nav-Data Quartermaster",
      "Fabricator",
    ]) {
      await home();
      await tap(shop);
      await check(shop.split(" ")[0].toLowerCase());
    }
    // Buying gear shows it in a toast that clears itself.
    await home();
    await tap("Jawa Sandcrawler");
    await p.locator(".deal button:enabled").first().tap();
    await p.locator(".toast").getByText("Scrap Pistol").waitFor();
    await p.waitForTimeout(250);
    await check("toast");
    await p.locator(".toast").waitFor({ state: "detached" });

    await home();
    await tap("Syndicates");
    await tap("Quartermaster");
    assert.equal(await p.locator(".stock .item-icon").count(), 5);
    await p.getByText("Kessel Spice-Runner Cloak").scrollIntoViewIfNeeded();
    await check("faction");

    // Loadout strip.
    await home();
    await p.getByText("Go to My Inventory").tap();
    await tap("+ Save");
    await tap("Manage");
    assert.equal(await p.locator(".icon-strip .item-icon").count(), 6);
    await check("loadout");

    // A patrol kill that drops contraband.
    await edit({
      place: { planet: 0, region: 1, site: 0 },
      wins: 1,
      enemy: {
        name: "Jawa Scavenger",
        tier: 1,
        boss: false,
        hp: 1,
        max: 10,
        shield: 0,
        guard: 0,
        power: 1,
      },
    });
    if (!(await p.locator(".controls").count())) {
      await home();
      await p.getByRole("button", { name: /^Resume combat/ }).tap();
    }
    await p.evaluate(() => {
      Math.random = () => 0.02;
    });
    await p.getByRole("button", { name: /^Primary Attack/ }).tap();
    await p
      .locator(".drops")
      .getByText(/Sealed Contraband/)
      .waitFor();
    assert.equal(await p.locator(".toast").count(), 0);
    await check("patrol-drop");

    // Every catalog item, listed.
    await p.getByLabel("Menu", { exact: true }).tap();
    await tap("Rim Database");
    await p.locator(".nav-drawer").waitFor({ state: "detached" });
    await p.locator(".tabs").getByText("Gear", { exact: true }).tap();
    await check("database");
    assert.equal(kinds.size, 23, [...kinds].join());
    assert.deepEqual(images, [], "no outside requests");
    assert.deepEqual(errors, []);
    await p.close();
    console.log(width + " passed");
  };
  await Promise.all(
    [
      [390, 844],
      [360, 740],
      [430, 932],
    ].map(run),
  );
} finally {
  await browser.close();
}
