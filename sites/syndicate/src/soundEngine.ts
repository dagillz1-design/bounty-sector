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
// Short mono edits from JDSherbert's Sci Fi UI SFX Pack (FREE).
// Cursor 2, Cancel 1, Select 1, Glitching, Select 2, Popup Open and Swipe 1.
const gains = {
  tap: 0.26,
  back: 0.11,
  gear: 0.075,
  decode: 0.08,
  mission: 0.12,
  comms: 0.13,
  scan: 0.1,
  "clone-blaster": 0.075,
  "gaster-blaster-v3": 0.105,
  "laser-shot-04": 0.11,
};
type Sample = keyof typeof gains;
const clips = new Map<Sample, Promise<AudioBuffer>>();
let specialTail: GainNode | undefined;
let sequence = 0;
let lastUI = -Infinity;
export function uiSound(
  cue: Exclude<Sample, "clone-blaster" | "gaster-blaster-v3" | "laser-shot-04">,
) {
  playSample(cue);
}
export function primaryShot() {
  playSample("clone-blaster");
}
export function heavyShot() {
  playSample("laser-shot-04");
}
function playSample(cue: Sample) {
  if (!enabled("sound") || !window.AudioContext) return;
  // The shell handles ordinary taps after specific action handlers run.
  const now = performance.now();
  if (cue === "tap" && now - lastUI < 60) return;
  const shot =
    cue === "clone-blaster" ||
    cue === "gaster-blaster-v3" ||
    cue === "laser-shot-04";
  if (!shot) lastUI = now;
  const request = shot ? null : ++sequence;
  try {
    const ctx = (context ??= new AudioContext({ latencyHint: "interactive" }));
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    let clip = clips.get(cue);
    if (!clip) {
      clip = fetch("/ui/" + cue + ".mp3")
        .then((r) => {
          if (!r.ok) throw new Error("Missing UI sound");
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data));
      clips.set(cue, clip);
    }
    void clip
      .then((buffer) => {
        if (
          (request !== null && request !== sequence) ||
          context !== ctx ||
          performance.now() - now > 400 ||
          !enabled("sound")
        )
          return;
        const voice = ctx.createBufferSource(),
          volume = ctx.createGain();
        voice.buffer = buffer;
        volume.gain.value = gains[cue];
        voice.connect(volume).connect(ctx.destination);
        if (cue === "gaster-blaster-v3") {
          // The sample lasts longer than the Special cooldown.
          if (specialTail?.context === ctx) {
            specialTail.gain.linearRampToValueAtTime(
              0,
              ctx.currentTime + 0.035,
            );
          }
          specialTail = volume;
          voice.onended = () => {
            if (specialTail === volume) specialTail = undefined;
          };
        }
        // Skip the laser recording's silent lead-in and trailing padding.
        if (cue === "laser-shot-04") voice.start(0, 0.09, 1);
        else voice.start();
      })
      .catch(() => {
        if (clips.get(cue) === clip) clips.delete(cue);
      });
  } catch {
    /* Sound is optional on restricted devices. */
  }
}
type Cue = "super" | "crit" | "break" | "drop" | "decode" | "level";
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
      case "super":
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
    if (hit.weapon === 0) primaryShot();
    else if (hit.weapon === 1) playSample("gaster-blaster-v3");
    else if (hit.weapon === 2) heavyShot();
    else play("super");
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
  if (next.contraband < old.contraband) {
    uiSound("decode");
    play("decode");
  } else if (
    next.missions > old.missions ||
    next.paid.length > old.paid.length ||
    (old.place !== next.place &&
      next.place.planet === 0 &&
      next.place.region === 1 &&
      !old.visited.some((v) => v.includes(" : Dune Sea : ")))
  ) {
    uiSound("mission");
  } else if (next.mail.length > old.mail.length) {
    uiSound("comms");
  } else if (
    next.bike !== old.bike ||
    (next.modules !== old.modules &&
      next.modules.some((n, i) => n !== old.modules[i])) ||
    (next.gear !== old.gear &&
      (next.gear.length !== old.gear.length ||
        next.gear.some(
          (g, i) =>
            g.id !== old.gear[i].id ||
            g.equipped !== old.gear[i].equipped ||
            g.locked !== old.gear[i].locked ||
            g.rating !== old.gear[i].rating ||
            g.plus !== old.gear[i].plus,
        )))
  ) {
    uiSound("gear");
  }
  if (next.level > old.level || next.rimRank > old.rimRank) play("level");
}
