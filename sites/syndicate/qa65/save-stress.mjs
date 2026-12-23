// Diagnostic probes only. All localStorage writes use a disposable browser context.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const url = "http://127.0.0.1:3000/";
const read = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("syndicate-account-v7")));
const tap = (p, t) => p.getByText(t, { exact: true }).first().tap();
const create = (p) => tap(p, "Create Hero");
const ctx = await browser.newContext({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 360, height: 740 },
});
ctx.setDefaultTimeout(6000);
await ctx.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
const p = await ctx.newPage(),
  errors = [];
p.on("pageerror", (e) => errors.push(e.name));
try {
  await p.goto(url);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await create(p);
  const seed = await read(p);
  const b = await ctx.newPage();
  await b.goto(url);
  await b.locator(".hub").waitFor();
  await tap(p, "Create a Hero");
  await create(p);
  console.log(
    "Heroes before older tab writes",
    (await read(p)).state.heroes.length,
  );
  await tap(b, "The Slicer");
  console.log(
    "Heroes after older tab opens Slicer",
    (await read(p)).state.heroes.length,
  );
  await tap(b, "Home");
  await tap(b, "Create a Hero");
  await create(b);
  assert.equal((await read(p)).state.heroes.length, 2);
  await b.locator(".save-warning").waitFor();
  await b.close();
  await p.evaluate(() =>
    localStorage.setItem("syndicate-account-v7", "{invalid"),
  );
  await p.reload();
  console.log(
    "Corrupt save",
    await p
      .locator("main")
      .innerText()
      .then((s) => s.slice(0, 60)),
  );
  assert.equal(await p.getByText("Create Hero", { exact: true }).count(), 0);
  await tap(p, "Restore previous save");
  await tap(p, "Confirm Restore");
  await p.locator(".hub").waitFor();
  assert.equal((await read(p)).state.heroes.length, 1);
  console.log("Recovered previous snapshot");
  await p.evaluate(() => {
    for (let n = 1024 * 1024; n > 0; n = Math.floor(n / 2)) {
      while (true)
        try {
          localStorage.pad = (localStorage.pad || "") + "x".repeat(n);
        } catch {
          break;
        }
    }
  });
  await tap(p, "Create a Hero");
  await create(p);
  console.log(
    "Storage full",
    errors,
    "stored heroes",
    (await read(p)).state.heroes.length,
    "visible",
    (await p.locator("main").innerText()).slice(0, 80),
  );
  assert.equal((await read(p)).state.heroes.length, 1);
  await p.getByText(/Save failed/).waitFor();
  assert.deepEqual(errors, []);
  await p.evaluate(() => localStorage.removeItem("pad"));
  await p.reload();
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  await tap(p, "Import Save");
  const h = seed.state.heroes[0];
  h.level = 1;
  h.bike = 1;
  h.hp = 100000;
  h.place = { planet: 4, region: 0, site: 0 };
  await p.locator("textarea").fill(JSON.stringify(seed));
  await tap(p, "Confirm Import");
  console.log(
    "Impossible save accepted",
    (await read(p)).state.heroes[0].hp === 100000,
  );
  assert.equal((await read(p)).state.heroes[0].hp, 100);
  for (const n of [0, 1000, 5000, 15000]) {
    Object.assign(h, {
      bike: -1,
      hp: 100,
      place: { planet: 0, region: 0, site: 0 },
      serial: n,
      mail: Array.from({ length: n }, (_, i) => ({
        id: i + 1,
        name: "Beskar Field Cloak",
        slot: 5,
        tier: 4,
        perks: Array(8).fill(["Defense", 7]),
        equipped: false,
        locked: false,
        rating: 56,
        value: 600,
      })),
    });
    const size = await p.evaluate((s) => {
      const raw = JSON.stringify(s);
      localStorage.clear();
      localStorage["syndicate-account"] = raw;
      return raw.length;
    }, seed);
    await p.reload();
    await p.locator(".event").tap();
    await p.locator(".strike").waitFor();
    const ms = await p.evaluate(() => {
      const btn = document.querySelector(".strike");
      const times = [];
      for (let i = 0; i < 25; i++) {
        const start = performance.now();
        btn.click();
        times.push(performance.now() - start);
      }
      return times.sort((a, b) => a - b);
    });
    assert((await read(p)).state.heroes[0].raid.damage > 0);
    await p.reload();
    await tap(p, "Holo-Courier");
    await p.getByText(n + " deliveries", { exact: true }).waitFor();
    assert.equal(
      await p.locator(".market .stock:not(.actions)").count(),
      Math.min(n, 20),
    );
    if (n) {
      await p.getByText(/Claim items/).tap();
      await p.reload();
      await tap(p, "Holo-Courier");
      await p.getByText(n - 36 + " deliveries", { exact: true }).waitFor();
    }
    console.log({ mail: n, chars: size, medianMs: ms[12], p95: ms[23] });
  }
} finally {
  await browser.close();
}
