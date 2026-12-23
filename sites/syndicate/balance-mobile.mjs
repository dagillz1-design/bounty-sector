import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import assert from "node:assert/strict";
let dir = process.argv[2] ?? "dist";
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve(dir, "." + (path === "/" ? "/index.html" : path));
  try {
    if (!file.startsWith(resolve(dir) + "/")) throw Error();
    const data = await readFile(file);
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader(
      "Content-Type",
      {
        ".js": "application/javascript",
        ".css": "text/css",
        ".html": "text/html",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base =
  process.env.TEST_URL || "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const tap = (s) => p.getByText(s, { exact: true }).first().tap();
  const read = () =>
    p.evaluate(
      () => JSON.parse(localStorage["syndicate-account-v7"]).state.heroes,
    );
  async function fit() {
    for (const width of [360, 390, 430]) {
      await p.setViewportSize({ width, height: 740 });
      assert(
        await p.evaluate(
          () => document.querySelector("main").scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto(base);
  await tap("Create Hero");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const old = await p.evaluate(() => {
    const k = "syndicate-account-v7",
      s = JSON.parse(localStorage[k]),
      h = s.state.heroes[0];
    delete h.balance;
    Object.assign(h, {
      level: 10,
      hp: 95,
      xp: 77,
      credits: 4444,
      lp: 100,
      gear: [
        {
          id: 1,
          tier: 2,
          name: "Saved rifle",
          value: 90,
          perks: [["Attack", 5]],
          locked: true,
          equipped: true,
          slot: 0,
          rating: 28,
        },
      ],
      serial: 1,
      place: { planet: 0, region: 1, site: 0 },
      enemy: {
        name: "Imperial Scout",
        tier: 2,
        hp: 10,
        max: 20,
        power: 1,
        guard: 0,
        shield: 0,
        boss: false,
        budget: 20,
      },
    });
    s.state.heroes.push({
      ...h,
      id: 2,
      level: 50,
      hp: 590,
      xp: 197,
      enemy: null,
    });
    localStorage[k] = JSON.stringify(s);
    return s;
  });
  dir = "dist";
  await p.reload();
  await p
    .evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    })
    .catch(() => {});
  await p.waitForFunction(() =>
    JSON.parse(localStorage["syndicate-account-v7"]).state.heroes.every(
      (h) => h.balance === 1 && h.elites,
    ),
  );
  const roster = await read();
  assert.equal(roster[0].xp, 21867);
  assert.equal(roster[0].hp, 73);
  assert.equal(roster[1].hp, 345);
  // Half of the Level 50 bar, on the Phase 10B curve.
  assert(Math.abs(roster[1].xp / 5340361 - 0.5) < 1e-6);
  assert.deepEqual(roster[0].gear, old.state.heroes[0].gear);
  assert.equal(roster[0].credits, 4444);
  assert(roster[0].enemy.power > 1);
  assert.deepEqual(
    await p.evaluate(() =>
      JSON.parse(localStorage["syndicate-account-v7-previous"]),
    ),
    old,
  );
  await p.reload();
  await p.locator(".controls").waitFor();
  assert.deepEqual(await read(), roster);
  await p.locator(".slot0").tap();
  await p.reload();
  await p.locator(".controls").waitFor();
  assert.equal((await read())[0].enemy.paidTaps, 1);
  await p.evaluate(() => {
    const k = "syndicate-account-v7",
      s = JSON.parse(localStorage[k]);
    Object.assign(s.state.heroes[0], {
      hp: 1,
      shield: 0,
      ready: 0,
      heat: 100,
      enemy: { ...s.state.heroes[0].enemy, hp: 200, max: 200, budget: 200 },
    });
    localStorage[k] = JSON.stringify(s);
  });
  await p.reload();
  await p.locator(".slot0").tap();
  await p.getByText(/Retreated to Mos Eisley/).waitFor();
  const [defeated] = await read();
  assert.equal(defeated.heat, 0);
  assert.equal(defeated.place.region, 0);
  assert.deepEqual(defeated.gear, roster[0].gear);
  await fit();
  assert.deepEqual(errors, []);
  console.log(
    "Save upgrade, backup, second hero, tap count, defeat and gear passed",
  );
} finally {
  await b.close();
  server.close();
}
