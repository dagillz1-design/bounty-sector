import type { Impact } from "./combat";
import type { Hero } from "./hero";

type Preference = "sound" | "haptics";
let context: AudioContext | undefined;
export function enabled(key: Preference) {
  try {
    return (
      (localStorage.getItem("rim-" + key) ??
        (key === "sound" ? "on" : "off")) === "on"
    );
  } catch {
    return false;
  }
}
export function configure(key: Preference, on: boolean) {
  localStorage.setItem("rim-" + key, on ? "on" : "off");
  if (key === "sound") {
    if (on) play("drop");
    else {
      const old = context;
      context = undefined;
      if (old) void old.close().catch(() => {});
    }
  }
}
type Cue =
  "primary" | "ion" | "heavy" | "crit" | "break" | "drop" | "decode" | "level";
// Only called from player actions. A denied context must never interrupt play.
function play(cue: Cue) {
  if (!enabled("sound") || !window.AudioContext) return;
  try {
    const ctx = (context ??= new AudioContext({ latencyHint: "interactive" }));
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    function tone(
      from: number,
      to: number,
      duration: number,
      volume: number,
      delay = 0,
      type: OscillatorType = "sine",
    ) {
      const at = now + delay,
        voice = ctx.createOscillator(),
        amp = ctx.createGain();
      voice.type = type;
      voice.frequency.setValueAtTime(from, at);
      voice.frequency.exponentialRampToValueAtTime(to, at + duration);
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(volume, at + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      voice.connect(amp).connect(ctx.destination);
      voice.start(at);
      voice.stop(at + duration + 0.01);
    }
    function notes(hz: number[], step: number, delay: number) {
      hz.forEach((n, i) => tone(n, n, 0.32, 0.032, delay + i * step));
    }
    switch (cue) {
      case "primary":
        tone(1260, 145, 0.17, 0.045, 0, "triangle");
        break;
      case "ion":
        tone(410, 1850, 0.19, 0.04);
        tone(1930, 115, 0.3, 0.034, 0.055, "triangle");
        break;
      case "heavy":
        tone(235, 39, 0.44, 0.09);
        tone(590, 90, 0.16, 0.032, 0, "triangle");
        break;
      case "break": {
        const noise = ctx.createBuffer(
          1,
          Math.round(ctx.sampleRate * 0.15),
          ctx.sampleRate,
        );
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++)
          data[i] =
            (Math.random() * 2 - 1) *
            0.049 *
            (1 - i / data.length) ** 2 *
            (i % 640 < 230 ? 1 : 0.15);
        const source = ctx.createBufferSource();
        source.buffer = noise;
        source.connect(ctx.destination);
        source.start(now + 0.04);
        break;
      }
      case "crit":
        notes([1319, 1976], 0.055, 0.05);
        break;
      case "drop":
        notes([988, 1480], 0.085, 0.14);
        break;
      case "decode":
        notes([392, 587, 784, 1175], 0.065, 0);
        break;
      case "level":
        notes([523, 659, 784, 1047, 1568], 0.11, 0.32);
        break;
    }
  } catch {
    /* Unavailable audio is optional. */
  }
}
export function feedback(old: Hero, next: Hero, hit?: Impact) {
  if (hit) {
    play(hit.weapon === 0 ? "primary" : hit.weapon === 1 ? "ion" : "heavy");
    if (hit.crit) play("crit");
    if (hit.broke) play("break");
    if ((hit.crit || next.wins > old.wins) && enabled("haptics")) {
      try {
        navigator.vibrate?.(15);
      } catch {
        /* Device policy may deny vibration. */
      }
    }
  }
  if (next.contraband > old.contraband) play("drop");
  if (next.contraband < old.contraband) play("decode");
  if (next.level > old.level) play("level");
}
