import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (let seed = 1; seed <= 3; seed++) {
    const width = [360, 390, 430][seed - 1];
    const p = await browser.newPage({
      viewport: { width, height: width * 2 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(10000);
    const file = readFileSync("/tmp/maxsaves/seed" + seed + ".json", "utf8");
    const tap = (t) => p.getByText(t, { exact: true }).first().tap();
    await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
    await p.goto("http://127.0.0.1:4163/");
    await tap("Create Hero");
    await p.getByLabel("Menu", { exact: true }).tap();
    await tap("Import Save");
    await p.locator("textarea").fill(file);
    await tap("Confirm Import");
    for (let i = 0; i < 2; i++) {
      await p.getByText("100.00%", { exact: true }).waitFor();
      assert(
        await p.evaluate(
          () => document.querySelector("main").scrollWidth <= innerWidth,
        ),
      );
      if (!i) await p.reload();
    }
    await tap("Game Progress");
    await p
      .getByText(/1287 \/ 1287 Dossier levels/)
      .first()
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      seed,
      width,
      "100 percent after import and reload, all dossiers, no overflow",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
