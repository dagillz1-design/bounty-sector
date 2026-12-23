// Usage: node holonet-mobile.mjs old-save.json (written before the Holo-Net update)
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const old = JSON.parse(readFileSync(process.argv[2], "utf8"));
const url = process.env.TEST_URL || "http://127.0.0.1:3000/";
const shots = process.env.SHOTS;
const k = "syndicate-account-v7";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const screens = [
  ["My Profile", "profile"],
  ["My Mercenary", "mercenary"],
  ["My Gear", "gear"],
  ["Cargo Hold", "cargo"],
  ["My Crew", "crew"],
  ["Holo-Mail", "mail"],
  ["Settings", "settings"],
  ["Most Wanted", "wanted"],
  ["Cantina Board", "cantina"],
  ["Field Manual / FAQ", "manual"],
  ["Rim Database", "database"],
  ["About / Patch Logs", "patch"],
  ["Switch Profile / Sign Out", "switch"],
  ["Spaceport Hub", "hub"],
];
try {
  const check = async ([width, height]) => {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const nav = p.getByRole("navigation", { name: "Navigation" });
    const save = () => p.evaluate((k) => JSON.parse(localStorage[k]).state, k);
    const snap = (name) =>
      shots && p.screenshot({ path: `${shots}/${name}-${width}.png` });
    // Nothing visible may cross either side of the screen.
    const fit = async (name) => {
      const wide = await p.evaluate(() => {
        const main = document.querySelector("main");
        const bad = [...document.querySelectorAll(".shell *")]
          .filter((e) => !e.closest("dialog:not([open]), svg, .impacts"))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5);
          })
          .map((e) => e.className || e.tagName);
        if (main.scrollWidth > main.clientWidth) bad.push("main");
        if (document.documentElement.scrollWidth > innerWidth) bad.push("page");
        return bad;
      });
      assert.deepEqual(wide, [], name + " overflows at " + width);
      await snap(name);
    };
    // A hero saved mid-fight resumes on Patrol.
    const home = async () => {
      await p.getByRole("button", { name: "Home" }).last().tap();
      await p.getByText(/^Welcome/).waitFor();
    };
    const settled = () => p.waitForTimeout(280);
    const menu = async () => {
      const back = p.locator(".profile-back");
      if (await back.count()) await back.tap();
      await p.getByLabel("Menu", { exact: true }).tap();
      await nav.waitFor();
      await settled();
    };
    const visit = async (label) => {
      await menu();
      await nav.getByText(label, { exact: true }).tap();
      await nav.waitFor({ state: "detached" });
    };
    await p.addInitScript(() => localStorage.setItem("outer-rim-intro", "off"));
    await p.goto(url);
    // Account pages work before the first hero, and hero pages stay locked.
    await menu();
    assert(await nav.getByText("My Gear").locator("..").isDisabled());
    await nav.getByText("My Profile").tap();
    await p.getByText("Create your first hero").waitFor();
    await settled();
    await fit("profile-new");

    // Load a save from the previous version.
    await p.evaluate(
      ([k, s]) => {
        localStorage.clear();
        localStorage.setItem("outer-rim-intro", "off");
        localStorage[k] = JSON.stringify(s);
      },
      [k, old],
    );
    await p.reload();
    await home();
    let s = await save();
    for (const [i, h] of old.state.heroes.entries()) {
      const { crewRank, ...kept } = s.heroes[i];
      assert.equal(crewRank, 0);
      assert.deepEqual(kept, h, "hero " + (i + 1) + " unchanged");
    }
    const { profile } = s;
    assert.equal(profile.streakDays, 1);
    assert.equal(
      profile.totalBattles,
      old.state.heroes.reduce((n, h) => n + h.wins + h.deaths, 0),
    );
    const unread = profile.holoMail.length;
    assert(unread >= 2);

    // Drawer: width, highlight, and every way to close it.
    await menu();
    const box = await p.locator(".nav-drawer").boundingBox();
    assert(Math.abs(box.width / width - 0.78) < 0.01);
    assert.equal(await nav.locator(".nav-row").count(), 14);
    const mail = nav.locator(".nav-row.alert");
    assert.equal(
      await mail.evaluate((e) => getComputedStyle(e).backgroundColor),
      "rgb(255, 232, 31)",
    );
    assert.equal(await mail.locator("b").textContent(), String(unread));
    await fit("drawer");
    await p.getByLabel("Close navigation").tap();
    await nav.waitFor({ state: "detached" });
    await menu();
    await p.touchscreen.tap(width - 12, height / 2);
    await nav.waitFor({ state: "detached" });
    const cdp = await p.context().newCDPSession(p);
    const swipe = async (from, to) => {
      const y = height / 2;
      const touch = (type, x) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x === null ? [] : [{ x, y }],
        });
      await touch("touchStart", from);
      for (let i = 1; i <= 8; i++)
        await touch("touchMove", from + ((to - from) * i) / 8);
      await touch("touchEnd", null);
    };
    await swipe(width / 2, width / 2 + 120);
    assert.equal(await nav.count(), 0, "only the edge opens it");
    await swipe(10, 170);
    await nav.waitFor();
    await settled();
    await swipe(200, 40);
    await nav.waitFor({ state: "detached" });

    // Every row opens its screen.
    for (const [label, name] of screens) {
      await visit(label);
      await settled();
      await fit(name);
    }

    // Holo-Alerts.
    await visit("My Profile");
    await p
      .getByLabel(/^Holo-Alerts/)
      .first()
      .tap();
    await p.getByText(unread + " unread Holo-Mail").waitFor();
    await settled();
    await fit("alerts");
    await p.getByText(unread + " unread Holo-Mail").tap();

    // One tap pays the active hero once.
    const before = (await save()).heroes[old.state.active - 1].credits;
    const owed = profile.holoMail.reduce((n, m) => n + m.credits, 0);
    await p.getByRole("button", { name: "Claim Attachment" }).last().tap();
    await p.getByText("Claimed ✓").waitFor();
    s = await save();
    assert.equal(s.heroes[s.active - 1].credits, before + 150);
    await p.getByRole("button", { name: "Claim Attachment" }).tap();
    await p.getByText("Claimed ✓").nth(1).waitFor();
    s = await save();
    assert.equal(s.heroes[s.active - 1].credits, before + owed);
    await p.getByText("Welcome to the Guild").tap();
    await settled();
    await fit("mail-open");
    await p.getByRole("button", { name: "Delete" }).tap();
    assert.equal((await save()).profile.holoMail.length, unread - 1);

    // Crew.
    await visit("My Crew");
    await p.getByLabel("Crew name").fill("Dune Sea Irregulars WWWW");
    await p.getByLabel(/^Tag/).fill("dsi!");
    await p.getByLabel("Motto").fill("W".repeat(80));
    await p.getByRole("button", { name: "Found crew" }).tap();
    await p.getByText("Crew perks").waitFor();
    await fit("crew-founded");
    s = await save();
    assert.equal(s.profile.crew.tag, "DSI");
    assert(s.heroes.every((h) => h.crewRank >= 1));

    // Callsign, then swap heroes from the roster.
    await visit("My Profile");
    await p.getByLabel("Edit callsign").tap();
    await p
      .getByLabel("Callsign", { exact: true })
      .fill("WWWWWWWWWWWWWWWWWWWW");
    await p.getByLabel("Save callsign").tap();
    await p.getByText("WWWWWWWWWWWWWWWWWWWW").waitFor();
    await fit("profile-long");
    await p.locator('.roster[aria-pressed="false"]').first().tap();
    assert.notEqual((await save()).active, s.active);

    // Database search.
    await visit("Rim Database");
    await p.getByLabel("Search the Rim Database").fill("tidal lance");
    await p.getByText("1 entry").waitFor();
    await p.getByText("Tidal Lance").waitFor();
    await p.getByLabel("Search the Rim Database").fill("beskar 50");
    await fit("database-search");

    // Both leaderboards with a filter, and the title screen.
    await visit("Most Wanted");
    await p.getByRole("button", { name: "Death Mark" }).tap();
    await fit("wanted-mark");
    s = await save();
    await p.reload();
    await home();
    assert.deepEqual(await save(), s, "a reload changes nothing");
    await visit("Switch Profile / Sign Out");
    await p.getByText("Sign out to title").tap();
    await p.getByRole("button", { name: "Tap to Start" }).waitFor();
    assert.deepEqual(errors, []);
    console.log(width + " × " + height + " passed");
    await p.close();
  };
  await Promise.all(
    [
      [320, 640],
      [360, 740],
      [390, 844],
      [430, 932],
    ].map(check),
  );
} finally {
  await browser.close();
}
