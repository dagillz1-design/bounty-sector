import { Loadouts } from "./Workbench";
import { useEffect, useState } from "react";
import { ChevronRight, Crosshair, Skull } from "lucide-react";
import {
  event,
  bossHP,
  payout,
  strike,
  pucks,
  redeem,
  streak,
  checkIn,
} from "./endgame";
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
export function Raid({ h }: Pick<Props, "h">) {
  const now = useClock(),
    b = event(h, now),
    capped = b.damage >= b.limit,
    r = payout(b.damage);
  const transact = useAccount((s) => s.transact);
  return (
    <section className="market">
      <Loadouts h={h} />
      <div className="funds">
        {b.planet} · Next boss in {clock(b.seconds)}
      </div>
      <div className="stock">
        <h2>{b.name}</h2>
        <progress value={b.hp} max={bossHP} />
        {b.hp.toLocaleString()} / {bossHP.toLocaleString()} HP
        <small>Simulated hunters · {b.hunters.toLocaleString()} damage</small>
        <small>
          Your damage · {b.damage.toLocaleString()} / {b.limit.toLocaleString()}
        </small>
      </div>
      <button
        className="create strike"
        disabled={!b.hp || capped}
        onClick={() => {
          const at = Date.now();
          if (at - h.raid.last >= 200) transact((x) => strike(x, at));
        }}
      >
        <Crosshair />
        {!b.hp ? "Defeated" : capped ? "Contribution complete" : "Attack boss"}
      </button>
      <p>
        {b.damage
          ? (h.log.find((s) => s.startsWith(b.name + " •")) ??
            "Rewards credited to this hero.")
          : "Join remotely from any sector. Tap to attack up to five times per second."}
      </p>
      <small className="px-4">
        First hit includes 20 Cr. Hourly damage limit rises to 10,000 at Lv 5
        and 60,000 at Lv 20.
      </small>
      <h2>Rewards earned this hour</h2>
      <div className="stock">
        {b.damage ? (h.raid.xp ?? r.xp) : 0} XP ·{" "}
        {b.damage ? (h.raid.credits ?? r.credits) : 0} Cr · {r.beskar} Beskar
        <small className="text-purple-300">
          {r.purple} Legendary · every 2,500 damage
        </small>
        <small className="text-red-300">
          {r.red} Triumphant · every 15,000 damage
        </small>
        <small>
          Rewards are deposited immediately. Earn 1 Beskar per 5,000 damage.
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
        Each puck pays 3 Guild Marks and one Legendary Contraband. A pledge adds
        up to 25 reputation. Resets at midnight UTC.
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
