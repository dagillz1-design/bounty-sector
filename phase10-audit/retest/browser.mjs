// Opens finished saves in a phone-size browser, visits the main screens and
// checks that nothing overflows, throws or changes after a reload.
// Usage: node browser.mjs saves-dir seed... (needs a served production build)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(
  import.meta.dirname + "/../../sites/syndicate/package.json",
)("playwright");
const url = process.env.TEST_URL || "http://127.0.0.1:3000/";
const k = "syndicate-account-v7";
const [dir, ...seeds] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const check = async (seed) => {
  const text = readFileSync(
    `${dir}/seed${String(seed).padStart(3, "0")}.json`,
    "utf8",
  );
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const read = () => p.evaluate((k) => JSON.parse(localStorage[k]).state, k);
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto(url);
  await p.evaluate(([k, s]) => (localStorage[k] = s), [k, text]);
  await p.reload();
  await p.locator(".hub, .controls").first().waitFor();
  const before = await read();
  assert.equal(before.heroes.length, 2);
  assert.equal(before.heroes[0].level, 99);
  assert.equal(before.heroes[1].level, 50);
  for (const label of [
    "My Profile",
    "My Mercenary",
    "My Gear",
    "Cargo Hold",
    "My Crew",
    "Holo-Mail",
    "Rim Database",
    "Spaceport Hub",
  ]) {
    const back = p.locator(".profile-back");
    if (await back.count()) await back.tap();
    await p.getByLabel("Menu", { exact: true }).tap();
    const nav = p.getByRole("navigation", { name: "Navigation" });
    await nav.getByText(label, { exact: true }).tap();
    await nav.waitFor({ state: "detached" });
    await p.waitForTimeout(200);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      label + " overflows",
    );
  }
  await p.reload();
  await p.locator(".hub, .controls").first().waitFor();
  const after = await read();
  assert.deepEqual(after.heroes, before.heroes);
  assert.deepEqual(errors, []);
  console.log("seed", seed, "ok", before.heroes[0].role, text.length, "bytes");
};
try {
  await Promise.all(seeds.map(check));
} finally {
  await browser.close();
}
