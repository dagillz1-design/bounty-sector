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
  await p.evaluate(() => {
    const key = "syndicate-account-v7",
      s = JSON.parse(localStorage[key]);
    Object.assign(s.state.heroes[0], { level: 99, wins: 1000, credits: 1729 });
    localStorage[key] = JSON.stringify(s);
  });
  dir = "dist";
  await p.reload();
  await p.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await p.getByText("Syndicates", { exact: true }).waitFor();
  await tap("Syndicates");
  await fit();
  await tap("Pledge");
  assert.equal((await read())[0].faction, 0);
  await p.reload();
  await tap("Syndicates");
  assert(await p.getByText("Pledge", { exact: true }).first().isDisabled());
  await tap("Quartermaster");
  await fit();
  await tap("Home");
  await tap("Triumphs");
  await fit();
  await tap("Claim");
  await p.reload();
  await tap("Create a Hero");
  await tap("Create Hero");
  let heroes = await read();
  assert.deepEqual(
    heroes.map((h) => h.badges),
    [[0], [0]],
  );
  assert.equal(heroes[0].beskar, 5);
  assert.equal(heroes[0].credits, 1729);
  await p.evaluate(() => {
    const k = "syndicate-account-v7",
      s = JSON.parse(localStorage[k]);
    s.state.active = 1;
    s.state.heroes[0].rep = [400, 0, 0];
    localStorage[k] = JSON.stringify(s);
  });
  await p.reload();
  await tap("Syndicates");
  await tap("Quartermaster");
  await tap("Claim");
  await p.reload();
  assert.equal((await read())[0].gear[0].tier, 4);
  for (const [zone, site] of [
    ["Coruscant Level 1313", "Freight Descent"],
    ["The Maw", "Debris Belt"],
  ]) {
    await tap("Go somewhere else & Patrol");
    await tap(zone);
    await tap(site);
    await fit();
    // Leaving a fight starts the 15-second Phase 10A recovery.
    await p.locator(".start:enabled").waitFor({ timeout: 17000 });
    await tap("Patrol Sector");
    await fit();
    await p.locator(".foe img").evaluate((i) => i.decode());
    await tap("Home");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Phase 7 upgrade, allegiance, roster, rewards and endgame combat passed",
  );
} finally {
  await b.close();
  server.close();
}
