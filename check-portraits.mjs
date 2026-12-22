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
  p.on("pageerror", (e) => console.log(e.message));
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto(base);
  await p.getByText("Create Hero", { exact: true }).tap();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  const saved = await p.evaluate(() =>
    localStorage.getItem("syndicate-account-v7"),
  );
  dir = "dist";
  await p.goto(base + "/portraits.html");
  // Let the prior offline shell receive the new worker before disconnecting.
  await p.getByText(/16 portraits|^Syndicates$/).first().waitFor();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("syndicate-account-v7")),
    saved,
  );
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("Go to Dossiers").tap();
  assert.equal(await p.locator(".dossier-button img").count(), 16);
  for (const btn of await p.locator(".dossier-button").all()) {
    await btn.tap();
    const img = p.locator("dialog[open] img");
    await img.evaluate((i) => i.decode());
    if (await p.locator("dialog[open] .variants").count()) {
      const src = await img.getAttribute("src");
      await p.locator("dialog[open] .variants button").last().tap();
      assert.notEqual(src, await img.getAttribute("src"));
    }
    await p.getByLabel("Close portrait").filter({ visible: true }).tap();
  }
  for (const name of ["Rival Guild Hunter", "Imperial Scout"]) {
    await p.goto(base + "/portraits.html");
    const expected = await p
      .getByLabel("View " + name + " portrait")
      .locator(".elite img")
      .getAttribute("src");
    await p.evaluate((name) => {
      const k = "syndicate-account-v7",
        s = JSON.parse(localStorage[k]);
      const h = s.state.heroes[0];
      h.place.region = 1;
      h.enemy = {
        name,
        tier: 4,
        hp: 50,
        max: 50,
        power: 4,
        shield: 0,
        guard: 0,
        boss: false,
      };
      localStorage[k] = JSON.stringify(s);
    }, name);
    await p.reload();
    assert.equal(
      (await p.locator(".foe img").getAttribute("src")) === expected,
      true,
    );
    await p.locator(".foe").tap();
    await p.locator("dialog[open] img").evaluate((i) => i.decode());
    await p.screenshot({ path: "/tmp/preview-portrait.png" });
    console.log(name, "IV passed");
  }
  console.log(
    "Save retained, all dossier rows, elite switches and combat portrait passed offline",
  );
} finally {
  await b.close();
  server.close();
}
