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
  await p.goto(base);
  await p.getByText("Create Hero", { exact: true }).tap();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  const saved = await p.evaluate(() =>
    localStorage.getItem("syndicate-account"),
  );
  assert.equal(JSON.parse(saved).version, 6);
  dir = "dist";
  await p.goto(base);
  await p.waitForFunction(
    () =>
      localStorage["syndicate-account-v7"] &&
      JSON.parse(localStorage["syndicate-account-v7"]).version === 7,
    undefined,
    { timeout: 18000 },
  );
  await p.getByText("Go to My Inventory").tap();
  await p.getByText("Workbench", { exact: true }).waitFor();
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("Go to My Inventory").tap();
  await p.getByText("Workbench", { exact: true }).waitFor();
  const upgraded = JSON.parse(
    await p.evaluate(() => localStorage["syndicate-account-v7"]),
  );
  const expected = JSON.parse(saved);
  Object.assign(expected.state.heroes[0], {
    scrapped: [],
    prestige: 0,
    bossPaid: 0,
    salvage: 0,
    presets: [null, null, null],
  });
  assert.deepEqual(upgraded.state, expected.state);
  console.log(
    "Cached Phase 6 to Phase 6.5 upgrade, preserved hero and offline launch passed",
  );
} finally {
  await b.close();
  server.close();
}
