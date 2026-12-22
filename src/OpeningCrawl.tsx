import { useEffect, useRef, useState } from "react";
import "./opening.css";

const key = "outer-rim-intro";
export function preference(sound = false) {
  try {
    return sound
      ? localStorage.getItem(key + "-sound") !== "off"
      : localStorage.getItem(key) !== "off";
  } catch {
    return !sound;
  }
}
export function IntroSettings({ replay }: { replay: () => void }) {
  const [show, setShow] = useState(() => preference()),
    [sound, setSound] = useState(() => preference(true)),
    [failed, warn] = useState(false);
  function toggle(audio: boolean) {
    const enabled = audio ? !sound : !show;
    try {
      localStorage.setItem(
        key + (audio ? "-sound" : ""),
        enabled ? "on" : "off",
      );
      (audio ? setSound : setShow)(enabled);
      warn(false);
    } catch {
      warn(true);
    }
  }
  return (
    <>
      <label className="row">
        Show Opening Crawl on Launch
        <input
          type="checkbox"
          className="ml-auto size-5"
          checked={show}
          onChange={() => toggle(false)}
        />
      </label>
      <label className="row">
        Opening Crawl Sound
        <input
          type="checkbox"
          className="ml-auto size-5"
          checked={sound}
          onChange={() => toggle(true)}
        />
      </label>
      {failed && <p role="alert">Could not save intro preferences.</p>}
      <button className="row" onClick={replay}>
        Replay Opening Crawl
      </button>
    </>
  );
}

// Voyager’s Anthem, 1:58.48–2:48.98. The accent at 2:02 lands on the logo.
function useAnthem(
  copy: React.RefObject<HTMLDivElement | null>,
  leaving: boolean,
) {
  const [playing, setPlaying] = useState(false);
  const [available, setAvailable] = useState(true);
  const toggle = useRef<() => void>(() => {});
  useEffect(() => {
    if (leaving || !window.AudioContext) {
      setAvailable(false);
      return;
    }
    let ctx: AudioContext | undefined,
      buffer: Promise<AudioBuffer> | undefined,
      voice: AudioBufferSourceNode | undefined;
    let gain: GainNode | undefined,
      disposed = false,
      request = 0;
    const abort = new AbortController();
    function silence() {
      request++;
      if (voice && gain && ctx) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.035);
        voice.stop(now + 0.18);
        voice = undefined;
      }
      if (!disposed) setPlaying(false);
    }
    async function play() {
      const id = ++request;
      try {
        const audio = (ctx ??= new AudioContext());
        if (audio.state !== "running") await audio.resume();
        if (disposed || request !== id || audio.state !== "running") return;
        buffer ??= fetch("/voyagers-anthem.mp3", { signal: abort.signal })
          .then((r) => r.arrayBuffer())
          .then((bytes) => audio.decodeAudioData(bytes));
        const data = await buffer;
        if (disposed || request !== id) return;
        const elapsed =
          Number(copy.current?.getAnimations()[0]?.currentTime ?? 0) / 1000;
        if (elapsed >= data.duration) return;
        voice = audio.createBufferSource();
        voice.buffer = data;
        gain = audio.createGain();
        voice.connect(gain).connect(audio.destination);
        gain.gain.setValueAtTime(0, audio.currentTime);
        gain.gain.linearRampToValueAtTime(0.68, audio.currentTime + 0.09);
        voice.start(0, Math.max(0, elapsed));
        setPlaying(true);
      } catch {
        if (!disposed) setPlaying(false);
      }
    }
    toggle.current = () => {
      if (voice) silence();
      else void play();
    };
    if (preference(true)) void play();
    return () => {
      disposed = true;
      abort.abort();
      silence();
      if (ctx) setTimeout(() => void ctx?.close().catch(() => {}), 200);
    };
  }, [leaving, copy]);
  return (
    available && (
      <button
        className="music"
        aria-pressed={playing}
        onClick={() => toggle.current()}
      >
        {playing ? "Mute Music" : "Play Music"}
      </button>
    )
  );
}

function stars(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 3);
  canvas.width = w * d;
  canvas.height = h * d;
  c.scale(d, d);
  let seed = 821;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "white";
  for (let i = 0; i < Math.min(4500, (w * h) / 240); i++) {
    c.globalAlpha = 0.25 + rand() * 0.75;
    c.beginPath();
    c.arc(rand() * w, rand() * h, 0.28 + rand() ** 4 * 0.95, 0, Math.PI * 2);
    c.fill();
  }
}

export function OpeningCrawl({ finish }: { finish: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [leaving, leave] = useState(false);
  const music = useAnthem(copy, leaving);
  useEffect(() => {
    if (leaving) {
      const t = setTimeout(finish, 280);
      return () => clearTimeout(t);
    }
    const el = copy.current!;
    const draw = () => stars(canvas.current!);
    draw();
    window.addEventListener("resize", draw);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave(true);
    };
    window.addEventListener("keydown", escape);
    // Reflow changes the travel distance, never the soundtrack duration.
    const size = () => {
      const distance =
        el.offsetHeight + el.parentElement!.clientHeight * 0.26 + 440;
      el.style.setProperty("--travel", -distance + "px");
    };
    size();
    window.addEventListener("resize", size);
    void document.fonts.ready.then(() => {
      if (copy.current === el) size();
    });
    return () => {
      window.removeEventListener("resize", draw);
      window.removeEventListener("resize", size);
      window.removeEventListener("keydown", escape);
    };
  }, [leaving, finish]);
  return (
    <div
      className={"opening" + (leaving ? " leaving" : "")}
      role="dialog"
      aria-label="Outer Rim: Syndicate opening crawl"
      aria-modal="true"
    >
      <canvas ref={canvas} aria-hidden="true" />
      {[
        [7, 13, "#dbc4ff"],
        [82, 23, "#fff"],
        [22, 36, "#ffe8ac"],
        [95, 58, "#b6deff"],
        [12, 73, "#fff"],
        [74, 83, "#e6cdff"],
        [49, 7, "#cfeaff"],
      ].map(([x, y, color], i) => (
        <span
          className="glint"
          aria-hidden="true"
          key={i}
          style={{
            left: x + "%",
            top: y + "%",
            color: String(color),
            animationDelay: -i * 0.83 + "s",
          }}
        />
      ))}
      <div className="prologue">
        A long time ago, on the lawless edge of the galaxy....
      </div>
      <svg
        className="recede"
        viewBox="0 0 700 220"
        aria-label="Outer Rim: Syndicate"
      >
        <text x="350" y="103" textLength="659" lengthAdjust="spacingAndGlyphs">
          OUTER RIM
        </text>
        <text x="350" y="207" textLength="659" lengthAdjust="spacingAndGlyphs">
          SYNDICATE
        </text>
      </svg>
      <div className="horizon">
        <div className="incline">
          <div className="story" ref={copy} onAnimationEnd={() => leave(true)}>
            <div>CHAPTER I</div>
            <div>SHADOWS OF THE RIM</div>
            <p>
              The Core Worlds burn with distant wars, leaving the forgotten
              frontier of the Outer Rim to rot. Without law or mercy, the
              dust-choked spaceports of TATOOINE have fallen under the iron grip
              of ruthless crime lords.
            </p>
            <p>
              From the shadows of Mos Eisley, three rival powers—the HUTT
              CARTEL, the PYKE SYNDICATE, and BLACK SUN—wage a silent war over
              spice routes, sealed contraband, and priceless Beskar. Imperial
              patrols tighten their chokehold, raising the heat on anyone bold
              enough to draw a blaster.
            </p>
            <p>
              No legends or saviors are coming to this frontier. Only Bounty
              Hunters, Enforcers, and Smugglers willing to risk everything for
              credits, reputation, and a starship fast enough to outrun their
              past. Your contract begins now....
            </p>
          </div>
        </div>
      </div>
      {music}
      <button onClick={() => leave(true)}>Skip Intro &gt;&gt;</button>
    </div>
  );
}
