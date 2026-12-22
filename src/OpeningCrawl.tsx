import { useLayoutEffect, useEffect, useRef, useState } from "react";
import "./opening.css";

const key = "outer-rim-intro";
export function preference() {
  try {
    return localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
}
export function IntroSettings({ replay }: { replay: () => void }) {
  const [show, setShow] = useState(preference),
    [failed, warn] = useState(false);
  function toggle() {
    try {
      localStorage.setItem(key, show ? "off" : "on");
      setShow(!show);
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
          onChange={toggle}
        />
      </label>
      {failed && <p role="alert">Could not save intro preferences.</p>}
      <button data-quiet className="row" onClick={replay}>
        Replay Opening Crawl
      </button>
    </>
  );
}

// Only a natural finish transfers the playing source beyond the crawl.
let stopBackground: (() => void) | undefined;
function fadeOut(audio: AudioContext, volume: GainNode | null) {
  const now = audio.currentTime;
  if (volume) {
    const level = volume.gain.value;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setValueAtTime(level, now);
    volume.gain.linearRampToValueAtTime(0, now + 0.14);
  }
  setTimeout(() => void audio.close().catch(() => {}), 180);
}

// Preload while waiting. Only the start gesture opens the audio device.
function useStart(leaving: boolean) {
  const [phase, setPhase] = useState<"waiting" | "loading" | "playing">(
    "waiting",
  );
  const bytes = useRef<Promise<ArrayBuffer | null> | null>(null);
  const context = useRef<AudioContext | null>(null);
  const track = useRef<AudioBufferSourceNode | null>(null);
  const volume = useRef<GainNode | null>(null);
  const started = useRef(false);
  useEffect(() => {
    stopBackground?.();
    const abort = new AbortController();
    bytes.current = fetch("/under-a-copper-sky-extended.mp3", {
      signal: abort.signal,
    })
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);
    return () => abort.abort();
  }, []);
  useLayoutEffect(() => {
    if (leaving) return;
    return () => {
      const audio = context.current;
      context.current = null;
      if (!audio) return;
      fadeOut(audio, volume.current);
    };
  }, [leaving]);
  async function start() {
    if (started.current || leaving) return;
    started.current = true;
    setPhase("loading");
    let timer: number | undefined;
    try {
      const audio = (context.current = new AudioContext());
      const unlocked = audio.resume();
      const prepare = async () => {
        const file = await bytes.current;
        if (!file) throw Error("Music unavailable");
        return audio.decodeAudioData(file);
      };
      const [data] = await Promise.race([
        Promise.all([prepare(), unlocked, document.fonts.ready]),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(reject, 12000);
        }),
      ]);
      if (context.current !== audio) return;
      const source = (track.current = audio.createBufferSource());
      source.buffer = data;
      const gain = (volume.current = audio.createGain());
      gain.gain.value = 0.68;
      source.connect(gain).connect(audio.destination);
    } catch {
      // A failed audio device or network must not lock the player out.
      track.current = null;
    } finally {
      clearTimeout(timer);
    }
    setPhase("playing");
  }
  // Unpause all three CSS animations and start the decoded track in the same frame.
  useLayoutEffect(() => {
    if (phase !== "playing" || leaving || !track.current || !volume.current)
      return;
    const now = track.current.context.currentTime;
    const level = volume.current.gain;
    // Ease under the last lines, then fade through the first 20 seconds of play.
    level.setValueAtTime(0.68, now + 45);
    level.linearRampToValueAtTime(0.3, now + 50.5);
    level.linearRampToValueAtTime(0, now + 70.5);
    track.current.start(0, 0);
  }, [phase, leaving]);
  function continueMusic() {
    const audio = context.current,
      source = track.current,
      gain = volume.current;
    if (!audio || !source || audio.currentTime >= source.buffer!.duration)
      return;
    context.current = null;
    source.onended = () => {
      stopBackground = undefined;
      void audio.close().catch(() => {});
    };
    stopBackground = () => {
      stopBackground = undefined;
      source.onended = null;
      fadeOut(audio, gain);
    };
  }
  return { phase, start, continueMusic };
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
  const { phase, start, continueMusic } = useStart(leaving);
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
      data-phase={phase}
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
          <div
            className="story"
            ref={copy}
            onAnimationEnd={() => {
              continueMusic();
              leave(true);
            }}
          >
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
      {phase === "playing" ? (
        <button onClick={() => leave(true)}>Skip Intro &gt;&gt;</button>
      ) : (
        <button
          className="launch"
          onClick={start}
          disabled={phase === "loading"}
          aria-label="Tap to Start"
        >
          <img src="/syndicate.svg" alt="" />
          <span className="launch-name">
            OUTER RIM<em>SYNDICATE</em>
          </span>
          <span className="launch-action" aria-live="polite">
            {phase === "waiting" ? "Tap to Start" : "Loading…"}
          </span>
        </button>
      )}
    </div>
  );
}
