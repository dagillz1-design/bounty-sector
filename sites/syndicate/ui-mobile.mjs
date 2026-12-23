import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem("outer-rim-intro", "off");
    window.voices = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      voices.push(this.buffer.duration);
      return result;
    };
  });
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  const tap = (s) => p.getByText(s, { exact: true }).first().tap();
  await tap("Create Hero");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.evaluate(() => {
    const k = "syndicate-account-v7",
      s = JSON.parse(localStorage[k]);
    Object.assign(s.state.heroes[0], {
      wins: 5,
      contraband: 1,
      boxes: [1, 0, 0, 0, 0],
    });
    localStorage[k] = JSON.stringify(s);
  });
  await p.reload();
  await p.context().setOffline(true);
  const clips = await p.evaluate(async () => {
    const ctx = new AudioContext();
    const entries = [];
    for (const name of [
      "gear",
      "tap",
      "decode",
      "mission",
      "comms",
      "scan",
      "back",
    ]) {
      const a = await fetch("/ui/" + name + ".mp3");
      const buf = await ctx.decodeAudioData(await a.arrayBuffer());
      assertNonzero(buf);
      entries.push([name, buf.duration]);
    }
    function assertNonzero(buf) {
      if (!buf.getChannelData(0).some((x) => Math.abs(x) > 0.01))
        throw Error("Silent clip");
    }
    await ctx.close();
    return Object.fromEntries(entries);
  });
  async function check(name, action) {
    await p.waitForTimeout(90);
    await p.evaluate(() => (voices.length = 0));
    await action();
    await p.waitForTimeout(230);
    const v = await p.evaluate(() => voices);
    console.log(name, v, clips[name]);
    assert.deepEqual(v, [clips[name]]);
  }
  await check("comms", () => tap("Comms"));
  await p.getByLabel("Close Comms").tap();
  await check("scan", () =>
    p
      .getByText(/Scan this sector/)
      .first()
      .tap(),
  );
  await check("back", () => p.getByLabel("Back", { exact: true }).tap());
  await check("tap", () => tap("The Slicer"));
  await check("decode", () => tap("Decode all"));
  await tap("Home");
  await check("gear", () => tap("Go to My Inventory"));
  await p.locator("summary").last().tap();
  await check("gear", () => tap("Equip"));
  await tap("Home");
  await tap("Guild Handler");
  await check("mission", () => tap("Claim mission"));
  await tap("Home");
  await p.getByLabel("Menu", { exact: true }).tap();
  await p.getByRole("navigation").getByText("Settings").tap();
  await p.getByLabel("Sound", { exact: true }).uncheck();
  await checkMute();
  async function checkMute() {
    await p.evaluate(() => (voices.length = 0));
    await tap("Home");
    await tap("Comms");
    await p.waitForTimeout(250);
    assert.deepEqual(await p.evaluate(() => voices), []);
  }
  assert.deepEqual(errors, []);
  console.log("Offline UI, equipment and mute passed");
} finally {
  await b.close();
}
