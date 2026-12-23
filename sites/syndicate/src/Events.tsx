import { heavyShot, primaryShot } from "./soundEngine";
import { defeatMs, maxHP } from "./combat";
import { Loadouts } from "./Workbench";
import { useEffect, useState } from "react";
import { ChevronRight, Crosshair, Skull } from "lucide-react";
import {
  event,
  payout,
  strike,
  pucks,
  redeem,
  streak,
  checkIn,
} from "./endgame";
import { bossHP, raidShare, raidHits } from "./syndicates";
import { useAccount, type Hero } from "./store";
import { today } from "./loot";
function clock(n: number) {
  return [Math.floor(n / 60), n % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export function useClock() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
type Props = { h: Hero; go: (s: string) => void };
export function Banner({ h, go }: Props) {
  const b = event(h, useClock());
  return (
    <button className="event" onClick={() => go("World Boss")}>
      <Skull />
      <span>
        {b.name}
        <small>
          {b.planet} · {b.hp ? "World Boss" : "Defeated"}
        </small>
      </span>
      <time>{clock(b.seconds)}</time>
      <ChevronRight size={18} />
    </button>
  );
}
export function Raid({ h, go }: Props) {
  function fire(action: "primary" | "heavy" | "super") {
    const ok = transact((x) => strike(x, Date.now(), action));
    if (ok && action === "primary") primaryShot();
    if (ok && action === "heavy") heavyShot();
    if (
      ok &&
      useAccount.getState().heroes.find((x) => x.id === h.id)!.deaths > h.deaths
    )
      go("Home");
  }
  const now = useClock(),
    b = event(h, now),
    capped = b.damage >= b.limit,
    r = payout(b.damage, b.qualified);
  const transact = useAccount((s) => s.transact);
  return (
    <section className="market">
      <Loadouts h={h} />
      <div className="funds">
        {b.planet} · Next boss in {clock(b.seconds)}
      </div>
      <div className="stock">
        <h2>{b.name}</h2>
        <strong className={b.qualified ? "text-green-400" : "text-amber-300"}>
          Participation Qualified: [{Math.floor(b.share * 100) / 100}% /{" "}
          {raidShare}%]{b.qualified && " ✓"}
        </strong>
        <small>
          {b.qualified
            ? "Eligible for Beskar, Contraband and Triumph credit"
            : `Or land ${raidHits} attacks · ${b.hits} / ${raidHits}`}
        </small>
        <progress value={b.hp} max={bossHP} />
        {b.hp.toLocaleString()} / {bossHP.toLocaleString()} HP
        <small>Simulated hunters · {b.hunters.toLocaleString()} damage</small>
        <small>
          Your damage · {b.damage.toLocaleString()} / {b.limit.toLocaleString()}
        </small>
      </div>
      <div className="stock">
        {h.hp} / {maxHP(h)} HP · {h.shield} shield
        <progress value={h.hp} max={maxHP(h)} />
        {h.enemy ? (
          <button onClick={() => go("Patrol")}>Resolve patrol first</button>
        ) : (
          <div data-quiet className="actions">
            <button disabled={!b.hp || capped} onClick={() => fire("primary")}>
              <Crosshair size={16} className="inline" />{" "}
              {!b.hp
                ? "Defeated"
                : capped
                  ? "Contribution complete"
                  : "Attack boss"}
            </button>
            <button
              disabled={!b.hp || capped || !h.ordnance}
              onClick={() => fire("heavy")}
            >
              Heavy · {h.ordnance}
            </button>
            <button
              disabled={!b.hp || capped || h.level < 5 || h.superAt > now}
              onClick={() => fire("super")}
            >
              Super{" "}
              {h.level < 5
                ? "Lv 5"
                : h.superAt > now
                  ? Math.ceil((h.superAt - now) / 1000) + "s"
                  : h.spec}
            </button>
          </div>
        )}
        {h.ready > now + 1100 && (
          <small>Recovering · {Math.ceil((h.ready - now) / 1000)}s</small>
        )}
      </div>
      <p>
        {b.damage
          ? (h.log.find((s) => s.startsWith(b.name + " •")) ??
            "Rewards credited to this hero.")
          : "Every attack draws return fire. Heavy attacks cost one round."}
      </p>
      <small className="px-4">
        Burst attacks reduce exposure. Defeat returns you to Mos Eisley for{" "}
        {defeatMs / 1000} seconds.
      </small>
      <h2>Rewards earned this hour</h2>
      <div className="stock">
        {b.damage ? (h.raid.xp ?? r.xp) : 0} XP ·{" "}
        {b.damage ? (h.raid.credits ?? r.credits) : 0} Cr · {r.beskar} Beskar
        <small className="text-purple-300">
          {r.purple} Legendary · every 25,000 damage · Lv 25+
        </small>
        <small className="text-red-300">
          {r.red} Triumphant · every 150,000 damage · Lv 50+
        </small>
        <small>
          XP and Credits arrive with each attack. Beskar and Contraband need
          qualified participation. Earn 1 Beskar per 50,000 damage.
        </small>
      </div>
    </section>
  );
}
export function Board({ h }: Pick<Props, "h">) {
  const now = useClock(),
    all = pucks(h, now);
  const transact = useAccount((s) => s.transact);
  return (
    <section className="market">
      <div className="funds">
        {all.filter((p) => p.paid).length}/10 claimed · {h.marks} Guild Marks
      </div>
      <p>
        Each puck pays 3 Guild Marks and one Legendary Contraband, or Rare
        before Lv 25. A pledge adds up to 25 reputation. Resets at midnight UTC.
      </p>
      {all.map((p, i) => (
        <div className="deal stock" key={p.key}>
          <div>
            {i === 9 ? "Collect Nav-Data" : "Eliminate " + p.key + "s"}
            <small>
              {p.key === "LP"
                ? "Patrol or scan sectors"
                : p.key === "Pyke Enforcer"
                  ? "Nar Shaddaa · Z-95"
                  : p.key === "Death Trooper"
                    ? "Corellia · YT-1300"
                    : "Tatooine · Dune Sea"}
            </small>
            <progress value={Math.min(p.done, p.goal)} max={p.goal} />
            <small>
              {Math.min(p.done, p.goal)} / {p.goal}
            </small>
          </div>
          <button
            disabled={p.done < p.goal || p.paid}
            onClick={() => transact((x) => redeem(x, i))}
          >
            {p.paid ? "Claimed" : "Claim"}
          </button>
        </div>
      ))}
    </section>
  );
}
export function CheckIn({ h, now }: { h: Hero; now: number }) {
  const transact = useAccount((s) => s.transact);
  const checked = h.checkDay === today(now);
  return (
    <div className="stock">
      Check-in streak · {streak(h, now)} days
      <small>
        100 Cr per streak day up to 700 Cr. Every seventh day adds 1 Beskar.
      </small>
      <button disabled={checked} onClick={() => transact((x) => checkIn(x))}>
        {checked ? "Checked in" : "Check in"}
      </button>
      {checked && (
        <small>
          {h.log.find((s) => s.startsWith("Day " + h.streak + " •"))}
        </small>
      )}
    </div>
  );
}
