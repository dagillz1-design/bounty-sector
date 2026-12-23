import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-write", "clipboard-read"],
  });
  const errors = [],
    issues = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(3500);
  await p.clock.setFixedTime(new Date("2026-02-01T00:12:00Z"));
  await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    await document.fonts.ready;
  });
  let screens = 0;
  async function audit(name) {
    screens++;
    for (const width of [360, 375, 390, 412, 430]) {
      await p.setViewportSize({ width, height: width === 360 ? 740 : 844 });
      const bad = await p.evaluate(() => {
        const main = document.querySelector("main");
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        const bad = [
          ...document.querySelectorAll(
            "body,main,header,footer,dialog[open],button,.stock,.row,summary",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.tagName + ": " + e.innerText.slice(0, 35));
        if (
          rect("header").top !== 0 ||
          Math.abs(rect("footer").bottom - innerHeight) > 1
        )
          bad.push("bars");
        for (const e of document.querySelectorAll(".entry>svg:last-child"))
          if (
            Math.abs(
              e.getBoundingClientRect().right -
                main.getBoundingClientRect().right +
                12,
            ) > 2
          )
            bad.push("chevron");
        for (const e of document.querySelectorAll(
          "button.entry,.market button,header button,footer button,.target,.line",
        ))
          if (e.clientHeight && e.getBoundingClientRect().height < 44)
            bad.push("short " + e.innerText);
        return bad;
      });
      if (bad.length) issues.push({ name, width, bad });
      if (width === 390)
        await p.screenshot({ path: "/tmp/qa-" + name + ".png" });
    }
  }
  const tap = (t) => p.getByText(t, { exact: true }).first().tap();
  const home = () => tap("Home");
  const menu = async () => {
    await p.getByLabel("Menu", { exact: true }).tap();
    await p.getByRole("navigation").getByText("Settings").tap();
  };
  const state = () =>
    p.evaluate(
      () => JSON.parse(localStorage.getItem("syndicate-account-v7")).state,
    );
  await audit("create");
  await tap("Create Hero");
  await tap("Create a Hero");
  await p.getByLabel("Species").selectOption("Trandoshan");
  await tap("Create Hero");
  const account = await state();
  Object.assign(account.heroes[1], {
    level: 20,
    hp: 290,
    credits: 15000,
    marks: 10,
    beskar: 15,
    contraband: 5,
    boxes: [1, 1, 1, 1, 1],
    puckDay: "2026-02-01",
    counts: { LP: 50 },
    day: "2026-02-01",
    dailyKills: 5,
    wins: 20,
  });
  await p.evaluate((state) => {
    localStorage.removeItem("syndicate-account-v7");
    localStorage.setItem(
      "syndicate-account",
      JSON.stringify({ version: 4, state }),
    );
  }, account);
  await p.reload();
  await audit("home");
  await tap("Game Progress");
  await audit("progress");
  await tap("Close");
  await tap("Bounty Board");
  await audit("board");
  await p.locator(".deal button:enabled").first().tap();
  assert.equal((await state()).heroes[1].marks, 13);
  await home();
  await tap("Daily Rewards");
  await tap("Check in");
  await tap("Claim 1 Beskar Ingot");
  await audit("daily");
  await home();
  await p.locator(".event").tap();
  await tap("Attack boss");
  await audit("boss");
  assert((await state()).heroes[1].raid.damage > 0);
  await home();
  for (const [i, name] of [
    "The Slicer",
    "Guild Handler",
    "Jawa Sandcrawler",
    "Hutt Black Market",
    "Stim / Booster Shop",
    "Limited Emblems",
    "Shipwright",
    "Holo-Courier",
    "Go to My Inventory",
    "Go to Dossiers",
    "Scan this sector (6 Left)",
    "☀ Trandoshan Bounty Hunter 20",
  ].entries()) {
    await tap(name);
    await audit("route" + i);
    if (i === 0) await tap("Decode all");
    if (i === 1) await tap("Claim mission");
    if (i >= 2 && i <= 6) await p.locator(".deal button:enabled").first().tap();
    if (i === 7) await p.locator("main button").first().tap();
    if (i === 8) {
      await p.locator("summary").first().tap();
      await audit("gear");
    }
    if (i === 10) {
      await p.locator(".market .row").first().tap();
      await audit("story");
    }
    await home();
  }
  await tap("Tatooine : Mos Eisley : Spaceport");
  await audit("locations");
  await tap("Dune Sea");
  await audit("zones");
  await tap("Moisture Farms");
  await audit("patrol");
  await p.locator(".target").first().tap();
  await audit("combat");
  await tap("Comms");
  await audit("drawer");
  await p.getByLabel("Close Comms").tap();
  await home();
  await menu();
  await audit("settings");
  await tap("Switch Hero");
  await audit("switch");
  await p.getByText("Human Bounty Hunter").tap();
  assert.equal((await state()).active, 1);
  await menu();
  await tap("Export Save");
  const json = await p.locator("textarea").inputValue();
  assert.deepEqual(JSON.parse(json).state, await state());
  await tap("Import Save");
  await p.locator("textarea").fill('{"version":5,"state":{"heroes":[{}]}}');
  await tap("Confirm Import");
  await p.getByRole("alert").waitFor();
  assert.equal((await state()).heroes.length, 2);
  await tap("Reset Save");
  await tap("Cancel");
  await tap("Reset Save");
  await tap("Confirm Reset");
  assert.equal((await state()).heroes.length, 0);
  await p.context().setOffline(true);
  await p.reload();
  await menu();
  await tap("Import Save");
  await p.locator("textarea").fill(json);
  await tap("Confirm Import");
  await p.locator(".hub").waitFor();
  assert.deepEqual(await state(), JSON.parse(json).state);
  console.log({ screens, errors, issues: JSON.stringify(issues.slice(0, 6)) });
  assert.deepEqual(errors, []);
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
