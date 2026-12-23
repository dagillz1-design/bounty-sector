import { clearText, minTier } from "./world";
import { Loadouts } from "./Workbench";
import { HeroStats } from "./Market";
import { Drops, found } from "./components/Drops";
import { PortraitViewer } from "./Portrait";
import { equipped, power, redChance } from "./loot";
import { nextGoal } from "./progression";
import { crestOf, titleOf } from "./cosmetics";
import { PrestigeBadge, PrestigePanel } from "./Prestige";
import { shieldCap, threat } from "./combat";
import type { Impact, Action } from "./combat";
import { useLayoutEffect, useEffect, useState, useRef } from "react";
import {
  Crosshair,
  Shield,
  Flame,
  MapPin,
  Zap,
  Radio,
  X,
  Rocket,
  ScanLine,
} from "lucide-react";
import { useAccount, type Hero } from "./store";

import { effects, specs, weapons, maxHP, coverPercent } from "./combat";
import "./combat.css";
type Props = { h: Hero; go: (page: string) => void };
function Meter({ n, max, color }: { n: number; max: number; color: string }) {
  return (
    <div className="meter">
      <div
        style={{
          transform: "scaleX(" + Math.min(1, n / Math.max(1, max)) + ")",
          background: color,
        }}
      />
    </div>
  );
}
import { Helmet } from "./Helmet";
import { roles } from "./store";
import { scout, fleePercent, recovery, type Enemy } from "./combat";
import {
  RotateCcw,
  Landmark,
  ChevronRight,
  Plus,
  Footprints,
  Coins,
  Navigation,
} from "lucide-react";
function Rank({ e }: { e: Enemy }) {
  return e.tier > 1 ? (
    <span aria-label={"Tier " + e.tier} className={"rank t" + e.tier}>
      <b>{["", "", "II", "III", "IV", "V"][e.tier]}</b>
    </span>
  ) : null;
}
function Nearby({ h, go }: Props) {
  const { fight, travel, drops } = useAccount();
  function search() {
    return Array.from({ length: 10 }, () => scout(h)).filter(
      (e): e is Enemy => !!e,
    );
  }
  const [list, replace] = useState(search);
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const rest = Math.max(0, Math.ceil((h.restUntil - now) / 1000));
  const next = nextGoal(h);
  const floor = minTier(h.marked, h.place);
  const locks = Object.entries(h.locks).filter(([, until]) => until > now);
  useEffect(() => {
    if (!list.length && !locks.length) replace(search());
  }, [locks.length, list.length]);
  return (
    <section className="field">
      <Loadouts h={h} />
      {h.place.planet >= 5 && (
        <p className="px-4 py-2 text-amber-300">
          {clearText(h, h.place)} · {redChance(h.place) * 100}% Red per drop ·
          Exclusive gear drops here
        </p>
      )}
      <div className="brief">
        <button aria-label="Hero" onClick={() => go("Hero")}>
          <Helmet i={roles.indexOf(h.role)} />
        </button>
        <div>
          {h.wins % 5 === 4
            ? "Boss patrol · " + Math.floor(h.bossPaid * 100) + "% cleared"
            : "Boss in " + (4 - (h.wins % 5)) + " more kills"}
          <div className="wallet">
            You have:{" "}
            <span>
              <Coins />
              {h.credits.toLocaleString()} Cr
            </span>{" "}
            <span>
              <Navigation />
              {h.lp.toLocaleString("en-US")} LP
            </span>
          </div>
        </div>
      </div>
      <div className="progress">
        <span className="float-right text-amber-200">
          Zone Lv {threat(h.place)}
          {floor > 1 && " · Tier " + ["", "", "II", "III", "IV"][floor] + "+"}
        </span>
        XP to {next.long}: {next.left.toLocaleString("en-US")}
        <Meter n={next.value} max={next.max} color="#ff5826" />
      </div>
      <div className="near">Nearby ({list.length} enemies) </div>
      {h.wins < 3 && (
        <small>
          Tap a target to fight. Take Cover has a 65% chance to heal. Repeat
          attempts restore less HP.
        </small>
      )}
      {rest > 0 && (
        <div className="notice" role="status">
          Recovering · next patrol in {rest}s
        </div>
      )}
      {h.heat > 50 && <small>Heat above 50% · Ambushes possible</small>}
      {locks.map(([name, t]) => (
        <small key={name}>
          {name} blocked · {Math.ceil((t - now) / 1000)}s
        </small>
      ))}
      {found(drops) && (
        <div className="drops" role="status">
          <Drops drops={drops} />
        </div>
      )}
      {h.log[0] &&
        !h.log[0].startsWith("Arrived") &&
        !(found(drops) && /Contraband|Exclusive/.test(h.log[0])) && (
          <div className="notice">{h.log[0]}</div>
        )}
      {list.map((e, i) => (
        <button
          className="target"
          key={i}
          disabled={rest > 0}
          onClick={() => fight({ target: e })}
        >
          <Rank e={e} />
          {e.name}
          {e.boss ? " • Boss" : ""}
          {e.guard > 0 && <small>Escort {e.guard}</small>}
          <span>
            {e.hp}
            <Plus />
            {!!e.shield && (
              <span className="armor">
                {e.shield}
                <Shield />
              </span>
            )}
          </span>
        </button>
      ))}
      <button className="line" onClick={() => replace(search())}>
        <RotateCcw />
        Look around…
        <ChevronRight />
      </button>
      <div className="near">What do you want to do?</div>
      <button
        className="line"
        onClick={() => {
          travel({ planet: 0, region: 0, site: 0 });
          go("Home");
        }}
      >
        <Landmark />
        Go back to Mos Eisley
        <small>Full HP · resets Heat</small>
        <ChevronRight />
      </button>
      <button className="line" onClick={() => go("Change Location")}>
        <MapPin />
        Change Location
        <ChevronRight />
      </button>
      <button
        className="line start"
        disabled={!list.length || rest > 0}
        onClick={() => fight("patrol")}
      >
        <Crosshair />
        {rest > 0 ? "Recovering · " + rest + "s" : "Patrol Sector"}
      </button>
    </section>
  );
}
export function Patrol({ h, go }: Props) {
  const act = useAccount((s) => s.fight);
  const arena = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const [hits, setHits] = useState<(Impact & { id: number })[]>([]);
  function fight(a: Action) {
    const hit = act(a);
    if (!hit) return;
    if (
      useAccount.getState().heroes.find((x) => x.id === h.id)!.deaths > h.deaths
    ) {
      go("Home");
      return;
    }
    const id = ++serial.current;
    setHits((list) => [...list.slice(-3), { ...hit, id }]);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      arena.current?.querySelector(".foe")?.animate?.(
        [
          { filter: "brightness(2.3)", transform: "translateX(2px)" },
          { filter: "brightness(1.4)", transform: "translateX(-2px)" },
          { filter: "brightness(1)", transform: "translateX(0)" },
        ],
        { duration: 155, easing: "ease-out" },
      );
  }
  const fighting = !!h.enemy;
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const main = field.current?.closest("main");
    if (main) main.scrollTop = 0;
  }, [fighting]);
  const effects = (
    <div className="impacts" aria-hidden="true">
      {hits.map((hit) => (
        <div
          key={hit.id}
          className="impact"
          onAnimationEnd={() =>
            setHits((list) => list.filter((x) => x.id !== hit.id))
          }
        >
          {hit.incoming > 0 && (
            <span className="counter">
              {hit.heavyStrike && "HEAVY STRIKE! "}−{hit.incoming}
            </span>
          )}
          <span
            className={
              "dealt " +
              (hit.crit ? "critical" : hit.doubleShield ? "doubled" : "")
            }
          >
            {hit.crit && "CRIT! "}−{hit.dealt}
            {hit.doubleShield && <strong>SHIELD 2x!</strong>}
          </span>
        </div>
      ))}
    </div>
  );
  const heat = (
    <div className="heat-strip" ref={field}>
      <Flame size={16} /> Imperial Heat{" "}
      <Meter n={h.heat} max={100} color="#ff8435" />
      <b>{h.heat}%</b>
    </div>
  );
  const [now, time] = useState(Date.now);
  const e = h.enemy;
  useEffect(() => {
    if (!e) return;
    const id = setInterval(() => time(Date.now()), 70);
    return () => clearInterval(id);
  }, [fighting]);
  if (!e)
    return (
      <>
        {heat}
        {effects}
        <Nearby h={h} go={go} />
      </>
    );
  const t = e.turn,
    busy = h.ready > now,
    seconds = Math.max(0, Math.ceil((h.superAt - now) / 1000));
  return (
    <>
      {heat}
      {effects}
      <section className="field duel">
        <div className="arena" ref={arena}>
          <button
            className="panel portrait"
            aria-label="Hero"
            onClick={() => go("Hero")}
          >
            <Helmet i={roles.indexOf(h.role)} />
          </button>
          <div className="mine">
            <Meter n={h.hp} max={maxHP(h)} color="#f0f6ff" />
            <Meter n={h.shield} max={shieldCap(h.level)} color="#42dfff" />
            <div>
              <span className="hp-value">
                {h.hp} / {maxHP(h)}
              </span>{" "}
              <Plus />{" "}
              <span className="armor">
                <span>{h.shield}</span>
                <Shield />
              </span>
            </div>
            {t ? (
              <>
                {t.label} for <b className="text-green-400">{t.dealt}</b>!
              </>
            ) : (
              h.log[0]
            )}
          </div>
          <PortraitViewer
            name={e.name}
            tier={e.tier}
            level={h.dossiers[e.name] ?? 0}
          >
            <Rank e={e} />
          </PortraitViewer>
          <div className="theirs">
            <span>
              {t ? (
                <>
                  It attacks you for{" "}
                  <b className="text-red-400">{t.incoming}</b>!
                </>
              ) : e.boss ? (
                "Boss • damage rewards"
              ) : e.ambush ? (
                "Ambush!"
              ) : (
                "Hostile contact"
              )}
            </span>
            <div>
              {e.guard > 0 && "Escort " + e.guard + " · "}
              {e.hp} <Plus />{" "}
              {!!e.shield && (
                <span className="armor">
                  {e.shield}
                  <Shield />
                </span>
              )}
            </div>
            <Meter n={e.shield} max={e.shieldMax ?? e.shield} color="#42dfff" />
            <Meter n={e.hp} max={e.max} color="#fa261c" />
          </div>
          <div className="wallet" aria-live="polite">
            {t ? (
              <>
                <span>XP +{t.xp}</span>
                <span>
                  <Coins /> +{t.credits}
                </span>
              </>
            ) : (
              <small>
                {e.boss ? "Rewards per damage dealt" : "Rewards per attack"}
              </small>
            )}
          </div>
        </div>
        <small className="block w-full text-center tabular-nums">
          {e.boss
            ? "Damage-based rewards"
            : String(e.paidTaps ?? 0).padStart(2, "0") +
              "/25 XP taps · Kill bonus available"}
          {e.shield > 0 && " · Shield · ½ primary / 2× special"}
        </small>
        <div className="controls">
          {([0, 1, 2] as const).map((i) => {
            const Icon = [Crosshair, ScanLine, Rocket][i],
              name = ["Primary", "Special", "Heavy"][i],
              ammo = ["∞", h.cells, h.ordnance][i];
            return (
              <button
                key={i}
                className={"line weapon slot" + i}
                aria-label={
                  name +
                  " Attack · " +
                  (equipped(h, i)?.name ?? weapons[i]) +
                  " · " +
                  ammo
                }
                disabled={
                  busy || (i === 1 && !h.cells) || (i === 2 && !h.ordnance)
                }
                onClick={() => fight(i)}
              >
                <span>
                  <Icon />
                  {name}
                </span>
                <small>
                  {i === 0
                    ? "Unlimited"
                    : ammo + (i === 1 ? " cells" : " rounds")}
                </small>
              </button>
            );
          })}
          <button
            className="line"
            disabled={busy || !!e.coverWait}
            onClick={() => fight("cover")}
          >
            <span>
              <Shield />
              Take Cover
            </span>
            <small>
              {e.coverWait
                ? e.coverWait + " attacks left"
                : "65% · +" + coverPercent(h) + "% HP"}
            </small>
          </button>
          <button
            className="line ultimate"
            disabled={busy || !!seconds || h.level < 5}
            onClick={() => fight("super")}
          >
            <span>
              <Zap />
              Super
            </span>
            <small>
              {h.level < 5
                ? "Unlocks Lv 5"
                : h.burst
                  ? h.burst + " hits left"
                  : seconds
                    ? seconds + "s"
                    : h.spec}
            </small>
          </button>
          <button className="line flee" onClick={() => fight("flee")}>
            <span>
              <Footprints />
              Flee
            </span>
            <small>
              +{fleePercent}% HP · {recovery(h) / 1000}s rest
            </small>
          </button>
        </div>
      </section>
    </>
  );
}
export function Profile({ h, go }: Props) {
  const specialize = useAccount((s) => s.specialize);
  return (
    <>
      <div className="row">
        {h.species} {h.role} · Lv {h.level} <PrestigeBadge h={h} />
      </div>
      <button className="row" onClick={() => go("My Inventory")}>
        Power {power(h)} · My Inventory ›
      </button>
      <div className="market pb-0!">
        <HeroStats h={h} />
      </div>
      <h2>Subclasses · Level 5</h2>
      {specs[h.role].map((s) => (
        <button
          className="row disabled:opacity-60"
          key={s}
          aria-pressed={s === h.spec && h.level >= 5}
          disabled={h.level < 5}
          onClick={() => specialize(s)}
        >
          <span>
            {s === h.spec && h.level >= 5 ? "✓ " : ""}
            {s}
            <small>{effects[s]}</small>
          </span>
        </button>
      ))}
      <PrestigePanel h={h} />
      <p>
        Renown · {h.prestige} · {h.marked ? 2 : 1} per kill
      </p>
      <p>Supers share a 3-minute cooldown.</p>
      {h.enemy && (
        <button className="create" onClick={() => go("Patrol")}>
          Resume combat
        </button>
      )}
      <button className="create" onClick={() => go("Switch Profile")}>
        Hero roster
      </button>
    </>
  );
}
export function Comms({ h, close }: { h?: Hero; close: () => void }) {
  const heroes = useAccount((s) => s.heroes);
  const [tab, filter] = useState("All");
  const [stats, toggle] = useState(false);
  const lines = (h?.log ?? []).filter(
    (line) =>
      tab === "All" ||
      (tab === "Loot Drops" &&
        /Contraband|Beskar|Recovered|Ordnance|Special Cell|Decoded|Guild Marks|Legendary|Triumphant/i.test(
          line,
        )) ||
      (tab === "Combat Log" &&
        /damage|Contact •|returned fire| down •|Kill bonus|Defeated|Fled |Cover •|empowered attacks|HP and shield restored|^Level /i.test(
          line,
        )),
  );
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="drawer"
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close();
      }}
    >
      <div className="comms-head">
        <div className="pair">
          <Radio />
          Comms
          {h && (
            <button aria-expanded={stats} onClick={() => toggle(!stats)}>
              Quick Stats
            </button>
          )}
          <button aria-label="Close Comms" onClick={() => ref.current?.close()}>
            <X />
          </button>
        </div>
        {h && stats && (
          <div className="stats-strip">
            Lv {h.level} <PrestigeBadge h={h} /> · {h.wins} kills · {h.deaths}{" "}
            deaths · {h.heat}% heat
            <br />
            {h.credits.toLocaleString()} Cr · {h.lp.toLocaleString("en-US")} LP
            · {h.contraband} sealed
          </div>
        )}
        <div className="channels">
          {["All", "Combat Log", "Loot Drops", "Cantina Chatter"].map(
            (name) => (
              <button
                key={name}
                aria-pressed={name === tab}
                onClick={() => {
                  filter(name);
                  if (ref.current) ref.current.scrollTop = 0;
                }}
              >
                {name}
              </button>
            ),
          )}
        </div>
      </div>
      {(tab === "All" || tab === "Cantina Chatter") && (
        <div className="row text-amber-300">
          Cantina ·{" "}
          {
            [
              "Keep your head down near the docks.",
              "Heard the guild is paying for live tips.",
              "Hot sectors draw better hauls.",
            ][(h?.wins ?? 0) % 3]
          }
        </div>
      )}
      {!lines.length && tab !== "All" && tab !== "Cantina Chatter" && (
        <div className="row">
          {tab === "Loot Drops" ? "No recent loot drops." : "No recent combat."}
        </div>
      )}
      {lines.map((line, i) => (
        <div key={i} className="row">
          {line}
        </div>
      ))}
      {(tab === "All" || tab === "Cantina Chatter") &&
        (h ? (
          heroes.map((h) => (
            <div key={h.id} className="row">
              {crestOf(h)} {h.species} {h.role} {h.level}{" "}
              <PrestigeBadge h={h} />
              {titleOf(h) ? ", " + titleOf(h) + "," : ""} joined the syndicate
              {h.marked ? " with a Death Mark" : ""}.
            </div>
          ))
        ) : (
          <p>No heroes recruited yet.</p>
        ))}
    </dialog>
  );
}
