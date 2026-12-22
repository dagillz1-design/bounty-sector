import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(4000);
  const tap = (s) => p.getByText(s, { exact: true }).first().tap();
  const skip = () => tap("Skip Intro >>");
  const menu = () => p.getByLabel("Menu", { exact: true }).tap();
  const goto = () => p.goto(process.env.TEST_URL || "http://127.0.0.1:3000/");
  await goto();
  await tap("Tap to Start");
  await skip();
  await menu();
  const toggle = p.getByLabel("Show Opening Crawl on Launch");
  assert(await toggle.isChecked());
  await toggle.uncheck();
  await p.reload();
  await tap("Create Hero");
  await menu();
  assert(!(await toggle.isChecked()));
  await toggle.check();
  assert.equal(await p.getByLabel("Opening Crawl Sound").count(), 0);
  await tap("Replay Opening Crawl");
  await tap("Tap to Start");
  await skip();
  await p.getByText("Syndicates", { exact: true }).waitFor();
  for (const width of [360, 390, 430]) {
    await p.setViewportSize({
      width,
      height: width === 360 ? 740 : width === 390 ? 844 : 932,
    });
    await p.reload();
    await tap("Tap to Start");
    await p.locator(".opening[data-phase=playing]").waitFor();
    await p.evaluate(() => document.fonts.ready.then(() => true));
    assert.equal(
      await p
        .locator(".story p")
        .first()
        .evaluate((el) => getComputedStyle(el).color),
      "rgb(255, 232, 31)",
    );
    assert(
      await p.evaluate(
        () =>
          document.fonts.check("900 120px Orbitron") &&
          document.fonts.check('24px "Pathway Gothic One"') &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    for (const t of [1500, 4200, 13000, 23000]) {
      await p.evaluate(
        (t) =>
          document
            .querySelector(".opening")
            .getAnimations({ subtree: true })
            .forEach((a) => {
              a.pause();
              a.currentTime = t;
            }),
        t,
      );
      await p.waitForTimeout(80);
      await p.screenshot({ path: "/tmp/crawl-" + width + "-" + t + ".png" });
    }
    await p.evaluate(() =>
      document.querySelector(".story").getAnimations()[0].finish(),
    );
    await p.locator(".opening").waitFor({ state: "detached" });
    await p.getByText("Syndicates", { exact: true }).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Launch, settings, replay, timeline, auto-finish, mobile widths passed",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await p.context().setOffline(true);
  await p.reload();
  await tap("Tap to Start");
  await p.locator(".opening[data-phase=playing]").waitFor();
  if (process.env.FULL_CRAWL) {
    const start = Date.now();
    await p.locator(".opening").waitFor({ state: "detached", timeout: 95000 });
    console.log("Offline playback completed in", (Date.now() - start) / 1000);
    await p.getByText("Syndicates", { exact: true }).waitFor();
    await p.reload();
    await tap("Tap to Start");
    await p.locator(".opening[data-phase=playing]").waitFor();
  }

  await p.evaluate(() =>
    document
      .querySelector(".opening")
      .getAnimations({ subtree: true })
      .forEach((a) => (a.currentTime = 18000)),
  );
  console.log(
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          let times = [];
          function frame(t) {
            times.push(t);
            if (times.length < 181) requestAnimationFrame(frame);
            else
              resolve({
                fps: 180000 / (t - times[0]),
                slowFrames: times.filter((v, i) => i && v - times[i - 1] > 25)
                  .length,
              });
          }
          requestAnimationFrame(frame);
        }),
    ),
  );
} finally {
  await b.close();
}
