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
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (t, offset) {
      const a = document.querySelector(".story").getAnimations()[0];
      starts.push([
        this.buffer.duration,
        offset,
        a.currentTime / 1000,
        a.effect.getComputedTiming().endTime / 1000,
      ]);
      window.lastVoice = this;
      return start.call(this, t, offset);
    };
  });
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000/");
  const tap = (s) => p.getByText(s, { exact: true }).tap();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForTimeout(600);
  if (await p.getByText("Play Music").isVisible()) await tap("Play Music");
  await tap("Mute Music");
  await tap("Play Music");
  await p.getByText("Mute Music").waitFor();
  await tap("Skip Intro >>");
  await p.locator(".opening").waitFor({ state: "detached" });
  assert.equal(await p.evaluate(() => lastVoice.context.state), "closed");
  await p.context().setOffline(true);
  await p.getByLabel("Menu", { exact: true }).tap();
  await tap("Replay Opening Crawl");
  await p.getByText("Mute Music").waitFor();
  const starts = await p.evaluate(() => window.starts);
  console.log(starts);
  assert.equal(starts.length, 3);
  for (const [duration, offset, elapsed, end] of starts) {
    assert(
      Math.abs(duration - 50.5) < 0.01 &&
        Math.abs(offset - elapsed) < 0.02 &&
        end === 50.5,
    );
  }
  await p.waitForTimeout(3500);
  const delta = await p.evaluate(() => {
    const a = document.querySelector(".story").getAnimations()[0];
    return lastVoice.context.currentTime - a.currentTime / 1000;
  });
  console.log("Audio clock minus animation clock", delta);
  await p.locator(".opening").waitFor({ state: "detached", timeout: 54000 });
  assert.equal(await p.evaluate(() => lastVoice.context.state), "closed");
  assert.deepEqual(errors, []);
  console.log("Offline soundtrack and automatic transition passed");
} finally {
  await b.close();
}
