import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.addInitScript(() => {
    localStorage.setItem("outer-rim-intro", "off");
    window.pulses = [];
    navigator.vibrate = (n) => {
      pulses.push(n);
      return true;
    };
    window.sounds = [];
    window.pews = 0;
    window.specialShots = 0;
    window.heavyShots = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      if (this.buffer && Math.abs(this.buffer.duration - 0.80508) < 0.002)
        pews++;
      if (this.buffer && Math.abs(this.buffer.duration - 1.9) < 0.06)
        specialShots++;
      if (
        this.buffer &&
        Math.abs(this.buffer.duration - 1.584) < 0.002 &&
        args[1] === 0.09
      )
        heavyShots++;
      return result;
    };
    window.tones = [];
    const freq = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (v, t) {
      if (v > 1) tones.push(v);

      return freq.call(this, v, t);
    };
    for (const method of ["createOscillator", "createBufferSource"]) {
      const old = AudioContext.prototype[method];
      AudioContext.prototype[method] = function () {
        sounds.push(method);
        return old.call(this);
      };
    }
  });
  const tap = (name) => p.getByText(name, { exact: true }).first().tap();
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await tap("Create Hero");
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  const sound = p.getByLabel("Sound", { exact: true });
  assert(await sound.isChecked());
  await sound.uncheck();
  await p.getByLabel("Haptic Feedback", { exact: true }).check();
  async function seed(hp) {
    await p.evaluate((hp) => {
      const k = "syndicate-account-v7",
        s = JSON.parse(localStorage[k]),
        h = s.state.heroes[0];
      Object.assign(h, {
        place: { planet: 0, region: 1, site: 0 },
        faction: 2,
        level: 20,
        hp: 290,
        ready: 0,
        heat: 50,
        enemy: {
          name: "Tusken Raider",
          tier: 3,
          boss: false,
          hp,
          max: hp,
          shield: 12,
          shieldMax: 12,
          guard: 0,
          power: 1,
        },
      });
      localStorage[k] = JSON.stringify(s);
    }, hp);
    await p.reload();
    await p.locator(".controls").waitFor();
    await p.evaluate(() => document.fonts.ready.then(() => true));
  }
  await seed(10000);
  await p.evaluate(() => (Math.random = () => 0.01));
  await p.locator(".slot1").tap();
  await p.locator(".critical strong").waitFor();
  assert.deepEqual(await p.evaluate(() => [sounds.length, pulses]), [0, [15]]);
  await p.waitForTimeout(720);
  await p.locator(".slot0").tap();
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => pews), 0);
  await tap("Home");
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  await sound.check();
  await seed(10000);
  await p.evaluate(() => (Math.random = () => 0.5));
  const special = p.waitForResponse((r) =>
    r.url().endsWith("/ui/gaster-blaster-v3.mp3"),
  );
  await p.locator(".slot1").tap();
  assert((await special).ok());
  await p.waitForFunction(() => specialShots === 1);
  assert.equal(await p.evaluate(() => pews), 0);
  await p.waitForTimeout(720);
  await p.locator(".slot1").tap();
  await p.waitForFunction(() => specialShots === 2);
  await p.screenshot({ path: "/tmp/ion9.png" });
  await p.waitForTimeout(850);
  const blaster = p.waitForResponse((r) =>
    r.url().endsWith("/ui/clone-blaster.mp3"),
  );
  await p.locator(".slot0").tap();
  assert((await blaster).ok());
  await p.waitForFunction(() => pews === 1);
  await p.waitForTimeout(300);
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(300);
    const result = await p.evaluate(async () => {
      const buttons = [...document.querySelectorAll(".controls button")];
      let changes = 0,
        slow = 0,
        frames = 0,
        last = 0,
        first = 0;
      const rects = () =>
        buttons.map((b) => {
          const { x, y, width, height } = b.getBoundingClientRect();
          return [x, y, width, height];
        });
      const start = rects(),
        time = performance.now(),
        before = pews;
      const shifts = [];
      const observer = new PerformanceObserver((list) =>
        list
          .getEntries()
          .forEach((e) =>
            shifts.push([
              e.value,
              e.sources.map((s) => [
                s.node?.parentElement?.className,
                s.node?.outerHTML?.slice(0, 140),
                s.previousRect.x,
                s.currentRect.x,
                s.previousRect.y,
                s.currentRect.y,
              ]),
            ]),
          ),
      );
      observer.observe({ type: "layout-shift" });
      const timer = setInterval(() => buttons[0].click(), 40);
      await new Promise((done) =>
        requestAnimationFrame(function frame(t) {
          if (!first) first = t;
          if (last && t - last > 25) slow++;
          last = t;
          frames++;
          if (JSON.stringify(rects()) !== JSON.stringify(start)) changes++;
          if (t - time < 3200) requestAnimationFrame(frame);
          else done();
        }),
      );
      clearInterval(timer);
      observer.disconnect();
      return {
        start,
        changes,
        slow,
        shifts,
        fps: ((frames - 1) * 1000) / (last - first),
        cues: pews - before,
        overflow: document.querySelector("main").scrollWidth > innerWidth,
      };
    });
    console.log(width, JSON.stringify(result));
    assert(
      !result.overflow &&
        result.shifts.length === 0 &&
        result.changes === 0 &&
        result.cues >= 8 &&
        result.cues <= 13,
    );
    assert(
      result.start.every(
        ([x, y, w, h]) =>
          y >= (height * 2) / 3 && x >= 0 && x + w <= width && h >= 44,
      ),
    );
  }
  await tap("Comms");
  await tap("Quick Stats");
  await tap("Combat Log");
  await p
    .locator(".drawer")
    .getByText(/returned fire/)
    .first()
    .waitFor();
  await tap("Loot Drops");
  await p.screenshot({ path: "/tmp/drawer9.png" });
  await tap("Cantina Chatter");
  await p
    .locator(".drawer")
    .getByText(/Cantina ·/)
    .waitFor();
  await p.getByLabel("Close Comms").tap();
  await seed(1);
  await p.evaluate(() => (Math.random = () => 0.01));
  const laser = p.waitForResponse((r) =>
    r.url().endsWith("/ui/laser-shot-04.mp3"),
  );
  await p.locator(".slot2").tap();
  assert((await laser).ok());
  assert.deepEqual(await p.evaluate(() => pulses), [15]);
  await p.locator(".impact .dealt").waitFor();
  await p.locator(".target").first().waitFor();
  await p.locator(".impact").waitFor({ state: "detached" });
  await tap("Home");
  await tap("The Slicer");
  await tap("Decode all");
  const tones = await p.evaluate(() => window.tones);
  assert.equal(await p.evaluate(() => heavyShots), 1);
  assert(!tones.includes(235));
  for (const cue of [1319, 988, 392]) assert(tones.includes(cue), cue);
  await tap("Home");
  await p.locator(".event").first().tap();
  await p.getByRole("button", { name: /Heavy ·/ }).tap();
  await p.waitForFunction(() => heavyShots === 2);
  assert.deepEqual(errors, []);
  console.log("Audio, haptic calls, channels, final-hit feedback passed");
} finally {
  await browser.close();
}
