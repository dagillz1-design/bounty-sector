import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--autoplay-policy=user-gesture-required"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.addInitScript(() => {
    window.starts = [];
    localStorage.setItem("outer-rim-intro-sound", "off");
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function (node, ...args) {
      if (this.buffer?.duration > 60) window.musicGain = node.gain;
      return connect.call(this, node, ...args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (t, offset) {
      if (this.buffer.duration < 2) return start.call(this, t, offset);
      const a = document.querySelector(".story").getAnimations()[0];
      starts.push([
        this.buffer.duration,
        offset,
        a.currentTime / 1000,
        a.effect.getComputedTiming().endTime / 1000,
      ]);
      window.lastVoice = this;
      window.originTime = this.context.currentTime;
      return start.call(this, t, offset);
    };
  });
  const track = p.waitForResponse((r) =>
    r.url().endsWith("/lawless-horizon.mp3"),
  );
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000/");
  assert((await track).ok());
  const tap = (s) => p.getByText(s, { exact: true }).tap();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForTimeout(4000);
  assert.deepEqual(await p.evaluate(() => starts), []);
  assert.equal(
    await p.locator(".story").evaluate((e) => e.getAnimations()[0].currentTime),
    0,
  );
  assert.equal(await p.locator(".opening button").count(), 1);
  await p.screenshot({ path: "/tmp/start.png" });
  await tap("Tap to Start");
  await p.waitForFunction(() => starts.length === 1);
  await tap("Skip Intro >>");
  await p.locator(".opening").waitFor({ state: "detached" });
  assert.equal(await p.evaluate(() => lastVoice.context.state), "closed");
  await tap("Create Hero");
  await p.context().setOffline(true);
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  await tap("Replay Opening Crawl");
  await tap("Tap to Start");
  await p.waitForFunction(() => starts.length === 2);
  const starts = await p.evaluate(() => window.starts);
  console.log(starts);
  assert.equal(starts.length, 2);
  for (const [duration, offset, elapsed, end] of starts) {
    assert(
      Math.abs(duration - 61) < 0.01 &&
        offset === 0 &&
        elapsed === 0 &&
        end === 50.5,
    );
  }
  await p.waitForTimeout(3500);
  const delta = await p.evaluate(() => {
    const a = document.querySelector(".story").getAnimations()[0];
    return lastVoice.context.currentTime - originTime - a.currentTime / 1000;
  });
  console.log("Audio clock minus animation clock", delta);
  assert(Math.abs(delta) < 0.08);
  await p.locator(".opening").waitFor({ state: "detached", timeout: 54000 });
  await p
    .getByText(/Mos Eisley/)
    .first()
    .waitFor();
  const gain = () => p.evaluate(() => musicGain.value);
  const arrival = await gain();
  assert(arrival > 0.2 && arrival < 0.35);
  assert.equal(await p.evaluate(() => lastVoice.context.state), "running");
  await p.waitForTimeout(5000);
  const mid = await gain();
  assert(mid > 0.05 && mid < arrival);
  await p.waitForFunction(() => lastVoice.context.state === "closed", null, {
    timeout: 7500,
  });
  console.log("Mos Eisley music gain", arrival, mid, await gain());
  assert.equal(await gain(), 0);
  assert.equal(await p.evaluate(() => starts.length), 2);
  assert.deepEqual(errors, []);
  console.log("Offline soundtrack and automatic transition passed");
} finally {
  await b.close();
}
