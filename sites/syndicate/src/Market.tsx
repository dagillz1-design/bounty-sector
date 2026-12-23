import { uiSound } from "./soundEngine";
import { Bench, Loadouts, Salvage } from "./Workbench";
import { expendable, presetNames } from "./workbench";
import { itemPower } from "./loot";
import { PortraitViewer } from "./Portrait";
import { CheckIn } from "./Events";
import { useEffect, useState } from "react";
import { useAccount, type Hero } from "./store";
import { attackPower, names, maxHP } from "./combat";
import {
  bikes,
  capacity,
  colors,
  equipped,
  power,
  rarity,
  rolls,
  sets,
  setCount,
  slots,
  stats,
  today,
  type Gear,
} from "./loot";
import {
  buy,
  claimMail,
  daily,
  decode,
  describe,
  explore,
  manage,
  mission,
  offers,
  stories,
  story,
  vendors,
  type Transaction,
} from "./economy";
import { remaining } from "./world";
import { gates, rarityCap } from "./progression";
import "./market.css";
export const pages = [
  ...vendors,
  "My Inventory",
  "Dossiers",
  "Sector scan",
  "Daily Rewards",
];
function Item({
  g,
  h,
  run,
}: {
  g: Gear;
  h: Hero;
  run: (t: Transaction) => void;
}) {
  const current = equipped(h, g.slot);
  const before = stats(h);
  const after = stats({
    ...h,
    gear: h.gear.map((x) =>
      x.slot === g.slot ? { ...x, equipped: x.id === g.id } : x,
    ),
  });
  const changes = (Object.keys(after) as (keyof typeof after)[]).flatMap(
    (k) => {
      const delta = after[k] - before[k];
      return delta
        ? [
            k +
              " " +
              (delta > 0 ? "+" : "") +
              delta +
              (k === "Defense" ? "" : "%"),
          ]
        : [];
    },
  );
  return (
    <details className="stock">
      <summary style={{ color: colors[g.tier] }}>
        {g.name} {g.equipped ? "✓ Equipped" : ""} {g.locked ? "• Locked" : ""}
        <small>
          {slots[g.slot]} · {rarity[g.tier]} · Power {itemPower(g)} · #{g.id}{" "}
          {presetNames(h, g.id).length ? "· Preset" : ""}
        </small>
      </summary>
      <p>{g.training ? "1 Attack • fixed damage" : describe(g.perks)}</p>
      {g.set !== undefined && (
        <p>
          <small className="text-amber-300">
            {sets[g.set].pieces[g.slot].perk} ·{" "}
            {describe([sets[g.set].pieces[g.slot].stat])}
          </small>
          <small>
            {sets[g.set].name} set · {setCount(h, g.set)}/6 equipped
          </small>
          {sets[g.set].bonuses.map(({ need, perk }) => (
            <small
              key={need}
              className={setCount(h, g.set!) >= need ? "text-green-400" : ""}
            >
              {need} pieces · {describe([perk])}
            </small>
          ))}
        </p>
      )}
      {!g.equipped && (
        <p>
          <small className="text-teal-300">
            {changes.length
              ? "Change · " + changes.join(" · ")
              : "No percentage change"}
          </small>
          Equipped · {current?.name ?? "Standard issue"}
          <small>
            {current?.training ? "1 Attack" : describe(current?.perks ?? [])}
          </small>
        </p>
      )}
      <div className="actions">
        <button onClick={() => run(manage(g.id, "equip"))}>
          {g.equipped ? "Unequip" : "Equip"}
        </button>
        <button onClick={() => run(manage(g.id, "lock"))}>
          {g.locked ? "Unlock" : "Lock"}
        </button>
        <button
          disabled={!expendable(h, g)}
          onClick={() => run(manage(g.id, "sell"))}
        >
          Sell {g.value} Cr
        </button>
      </div>
      <Bench h={h} g={g} run={run} />
    </details>
  );
}
export function Market({
  h,
  page,
  go,
}: {
  h: Hero;
  page: string;
  go: (s: string) => void;
}) {
  const transact = useAccount((s) => s.transact);
  const [message, set] = useState("");
  const [slot, filter] = useState(-1);
  const [mailPage, changePage] = useState(0);
  const start = Math.min(
    mailPage * 20,
    Math.max(0, Math.floor((h.mail.length - 1) / 20) * 20),
  );
  const [now, time] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => time(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  function run(t: Transaction) {
    transact(t);
    const next = useAccount.getState().heroes.find((x) => x.id === h.id);
    set(next === h ? "Action unavailable" : (next?.log[0] ?? ""));
  }
  const idx = story(h),
    event = stories[idx],
    left = remaining(h.scans, h.place);
  const ready = h.boxes
    .slice(0, rarityCap(h.level) + 1)
    .reduce((sum, n) => sum + n, 0);
  const todayKills = h.day === today(now) ? h.dailyKills : 0;
  return (
    <section className="market">
      <div className="funds">
        {h.credits.toLocaleString()} Cr · {h.marks} Guild Marks · {h.beskar}{" "}
        Beskar Ingots
      </div>
      {message && <div role="status">{message}</div>}
      {page === "My Inventory" && (
        <>
          <Loadouts h={h} />
          <Salvage h={h} run={run} />
          <h2>
            Power {power(h)} · K/D {h.wins}/{h.deaths}
          </h2>
          <div className="stock">
            {h.hp}/{maxHP(h)} HP · {h.cells} Special Cells · {h.ordnance} Heavy
            Ordnance
            <small>
              {Object.entries(stats(h))
                .map(([k, v]) => k + " " + v + (k === "Defense" ? "" : "%"))
                .join(" · ")}
            </small>
            <small>
              Attack {attackPower(h)} · Defense reduces hits by{" "}
              {Math.min(
                80,
                Math.round(100 - 10000 / (100 + 1.4 * stats(h).Defense)),
              )}
              % · Evade cap 15%
            </small>
            <small>{h.inventory.join(" · ")}</small>
          </div>
          <button className="row" onClick={() => go("The Slicer")}>
            Sealed Contraband · {h.contraband} ›
          </button>
          <h2>
            Equipment · {h.gear.length}/{capacity}
          </h2>
          <select
            aria-label="Gear slot"
            value={slot}
            onChange={(e) => filter(Number(e.target.value))}
          >
            <option value={-1}>All slots</option>
            {slots.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
          {!h.gear.length && (
            <p>
              Decode contraband or visit the Guild Handler to replace standard
              issue gear.
            </p>
          )}
          {[...h.gear]
            .reverse()
            .filter((g) => slot < 0 || g.slot === slot)
            .map((g) => (
              <Item key={g.id} g={g} h={h} run={run} />
            ))}
          <h2>Speeder bay</h2>
          {!h.bikes.length && (
            <button className="row" onClick={() => go(vendors[0])}>
              Browse Hutt Black Market ›
            </button>
          )}
          {h.bikes.map((i) => (
            <button
              key={i}
              className="row"
              onClick={() =>
                run((x) => {
                  x.bike = x.bike === i ? -1 : i;
                  return x.bike === -1 ? "Parked" : bikes[i].name + " equipped";
                })
              }
            >
              <span>
                {bikes[i].name} · {h.bike === i ? "Park" : "Equip"}
                <small>{describe(bikes[i].perks)}</small>
              </span>
            </button>
          ))}
        </>
      )}
      {page === "The Slicer" && (
        <>
          <h2>
            Power {power(h)} · {h.contraband} sealed
          </h2>
          <p>
            Level, equipped gear Power and K/D increase Power and improve perk
            rolls. Weapon Power raises attack. Armor, helmet and cloak Power
            increase HP and defense. Excess stats scale down at low levels.
            Extra gear goes to the Holo-Courier.
          </p>
          <button className="row" onClick={() => go("My Inventory")}>
            Gear Workbench · {h.salvage} parts ›
          </button>
          {rarity.map((name, i) => (
            <div className="stock deal" key={name}>
              <div style={{ color: colors[i] }}>
                {name} × {h.boxes[i]}
                <small>
                  {rolls[i]} perks
                  {i > rarityCap(h.level) && " · Unlocks at Lv " + gates[i]}
                </small>
              </div>
              <button
                disabled={!h.boxes[i] || i > rarityCap(h.level)}
                onClick={() => run(decode(i))}
              >
                Decode
              </button>
            </div>
          ))}
          <button
            className="create"
            disabled={!ready}
            onClick={() => run(decode())}
          >
            {ready > 36 ? "Decode next 36" : "Decode all"}
          </button>
        </>
      )}
      {page === "Dossiers" && (
        <>
          <p>
            <strong>16 portraits · Tap a dossier to inspect</strong>
            <br />
            Each level adds 0.5% XP and Credits against that enemy.
          </p>
          {names.map((n) => (
            <PortraitViewer key={n} name={n} level={h.dossiers[n] ?? 0} />
          ))}
        </>
      )}
      {page === "Sector scan" && (
        <>
          {!message && left > 0 && (
            <>
              <h2>{left} signals left</h2>
              <p>{event[0]}</p>
              {[0, 1].map((i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => run(explore(idx, i))}
                >
                  {event[1 + 2 * i]} ›
                </button>
              ))}
            </>
          )}
          {message && left > 0 && (
            <button
              className="row"
              onClick={() => {
                uiSound("scan");
                set("");
              }}
            >
              Scan again · {left} left ›
            </button>
          )}
          {!left && !message && <p>Sector fully scanned.</p>}
          <button className="create" onClick={() => go("Home")}>
            Close
          </button>
        </>
      )}
      {page === "Daily Rewards" && <CheckIn h={h} now={now} />}
      {page === "Daily Rewards" && (
        <div className="stock">
          Defeat five enemies · {Math.min(5, todayKills)}/5
          <small>Resets at midnight UTC</small>
          <button
            disabled={todayKills < 5 || h.claimed}
            onClick={() => run(daily)}
          >
            {todayKills >= 5 && h.claimed ? "Claimed" : "Claim 1 Beskar Ingot"}
          </button>
        </div>
      )}
      {page === vendors[2] && (
        <div className="stock">
          Guild mission · {h.wins}/{5 * (h.missions + 1)} kills
          <small>2 Guild Marks and a cloak, up to Rare, every five kills</small>
          <button
            disabled={h.wins < 5 * (h.missions + 1)}
            onClick={() => run(mission)}
          >
            Claim mission
          </button>
        </div>
      )}
      {page === vendors[5] && (
        <>
          <h2>{h.mail.length} deliveries</h2>
          <button
            className="row"
            disabled={!h.mail.length || h.gear.length >= capacity}
            onClick={() => run(claimMail)}
          >
            Claim items · {capacity - h.gear.length} spaces free
          </button>
          {h.mail.length > 20 && (
            <div className="stock actions">
              <button
                disabled={!start}
                onClick={() => changePage(start / 20 - 1)}
              >
                Previous
              </button>
              {start / 20 + 1} / {Math.ceil(h.mail.length / 20)}
              <button
                disabled={start + 20 >= h.mail.length}
                onClick={() => changePage(start / 20 + 1)}
              >
                Next
              </button>
            </div>
          )}
          {h.mail.slice(start, start + 20).map((g) => (
            <div key={g.id} className="stock" style={{ color: colors[g.tier] }}>
              {g.name}
              <small>{describe(g.perks)}</small>
            </div>
          ))}
        </>
      )}
      {page === vendors[6] && <h2>Sale · 15% off included</h2>}
      {page === vendors[7] && (
        <p>
          Docking Bay · Each ship permanently unlocks its route from level 5.
        </p>
      )}
      {page === vendors[4] &&
        Object.entries(h.boosts).map(
          ([k, v]) =>
            v > now && (
              <p key={k}>
                {k} boost · {Math.ceil((v - now) / 60000)} min left
              </p>
            ),
        )}
      {offers(h)
        .filter((o) => o.vendor === page)
        .map((o) => (
          <div className="stock deal" key={o.name}>
            <div>
              {o.name}
              <small>{o.detail}</small>
            </div>
            <button
              disabled={
                o.owned || h[o.currency] < o.cost || h.level < (o.level ?? 1)
              }
              onClick={() => run(buy(o.name))}
            >
              {o.owned
                ? "Owned"
                : h.level < (o.level ?? 1)
                  ? "Lv " + o.level
                  : o.cost +
                    " " +
                    { credits: "Cr", marks: "Marks", beskar: "Beskar" }[
                      o.currency
                    ]}
            </button>
          </div>
        ))}
      {vendors.includes(page) && (
        <button className="create" onClick={() => go("My Inventory")}>
          My Inventory
        </button>
      )}
      {page === vendors[7] && (
        <button className="row" onClick={() => go("Change Location")}>
          Change Location ›
        </button>
      )}
    </section>
  );
}
