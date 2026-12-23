import { uiSound } from "./soundEngine";
import { Bench, Loadouts, Salvage } from "./Workbench";
import { expendable, presetNames } from "./workbench";
import { itemPower } from "./loot";
import { PortraitViewer } from "./Portrait";
import { CheckIn } from "./Events";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useAccount, type Hero } from "./store";
import { attackPower, names, maxHP } from "./combat";
import { catalogItem, iconOf } from "./data/lootCatalog";
import { ItemIcon, ItemTag } from "./components/ItemIcon";
import { ContrabandIcon, fills, shades } from "./components/ContrabandIcon";
import { GearPerks, Perks } from "./components/Perks";
import { GearLine } from "./components/Drops";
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
  available,
  buy,
  claimMail,
  daily,
  decode,
  decodeLimit,
  describe,
  explore,
  manage,
  mission,
  offers,
  maxBacta,
  quartermasterLevel,
  resetScan,
  stories,
  story,
  vendors,
  type Transaction,
} from "./economy";
import { address, remaining } from "./world";
import { affordable, balanceText, priceText, type Price } from "./wallet";
import { cosmetics, wear, worn } from "./cosmetics";
import {
  hasShip,
  install,
  maxTier,
  modulePrices,
  modules,
  shipyardLevel,
} from "./shipyard";
import { gates, rarityCap } from "./progression";
import "./market.css";
export const pages = [
  ...vendors,
  "My Gear",
  "My Inventory",
  "Dossiers",
  "Sector scan",
  "Daily Rewards",
];
const boostNames: Record<keyof Hero["boosts"], string> = {
  XP: "XP boost",
  Credits: "Credits boost",
  Boss: "Boss Hunter stim",
  Attack: "Kyber Overcharge",
  Loot: "Contraband Magnet",
};
export function HeroStats({ h }: { h: Hero }) {
  return (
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
        {Math.min(80, Math.round(100 - 10000 / (100 + 1.4 * stats(h).Defense)))}
        % · Evade cap 15%
      </small>
      <small>{h.inventory.join(" · ")}</small>
    </div>
  );
}
function Hangar({ h, run }: { h: Hero; run: (t: Transaction) => void }) {
  return (
    <>
      <h2>Docking Bay 94 · Modules</h2>
      <p>
        {h.level < shipyardLevel || !hasShip(h)
          ? "Reach Level 5 and buy a starship to install modules."
          : "Permanent upgrades for this hero. Spending LP never locks a sector."}
      </p>
      {modules.map(({ name, effect }, i) => {
        const tier = h.modules[i],
          full = tier === maxTier,
          price = modulePrices[tier];
        return (
          <div className="stock" key={name}>
            <strong className="text-amber-300">{name}</strong> · Tier {tier}/
            {maxTier}
            <progress value={tier} max={maxTier} />
            {tier > 0 && <small>Now · {effect(tier)}</small>}
            {!full && (
              <small className="text-teal-300">Next · {effect(tier + 1)}</small>
            )}
            <button
              disabled={
                full ||
                h.level < shipyardLevel ||
                !hasShip(h) ||
                !affordable(h, price)
              }
              onClick={() => run(install(i))}
            >
              {full ? "Maximum tier" : "Install · " + priceText(price)}
            </button>
          </div>
        );
      })}
    </>
  );
}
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
  const icon = iconOf(g);
  const flavor = catalogItem(g.name)?.flavorText;
  return (
    <details className="stock">
      <summary className="item-row">
        <ItemIcon {...icon} />
        <div className="item-copy">
          <span style={{ color: colors[g.tier] }}>
            {g.name}
            {g.plus ? " +" + g.plus : ""}
          </span>{" "}
          <ItemTag tag={icon.tag} />{" "}
          {g.equipped && <span className="state">✓ Equipped</span>}{" "}
          {g.locked && <span className="state">• Locked</span>}
          <small>
            {slots[g.slot]} · {rarity[g.tier]} · Power {itemPower(g)} · #{g.id}{" "}
            {presetNames(h, g.id).length ? "· Preset" : ""}
          </small>
          <GearPerks g={g} />
        </div>
        <ChevronRight size={18} className="chevron" />
      </summary>
      {flavor && <p className="flavor">{flavor}</p>}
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
          {current && <GearPerks g={current} />}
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
          onClick={() => {
            if (
              !g.plus ||
              confirm(
                "Sell " + g.name + " +" + g.plus + "? Its upgrades are lost.",
              )
            )
              run(manage(g.id, "sell"));
          }}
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
  const [decoded, reveal] = useState<Gear[]>([]);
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
    reveal(next === h ? [] : useAccount.getState().drops.gear);
  }
  const idx = story(h),
    event = stories[idx],
    left = remaining(h, h.place);
  const ready = h.boxes
    .slice(0, rarityCap(h.level) + 1)
    .reduce((sum, n) => sum + n, 0);
  // Each shop shows only the currencies it takes, so the bar stays on one line.
  const held: Price =
    page === vendors[7]
      ? { credits: h.credits, lp: h.lp }
      : page === vendors[8]
        ? { lp: h.lp }
        : page === vendors[9] || page === "My Gear"
          ? { credits: h.credits, salvage: h.salvage, beskar: h.beskar }
          : { credits: h.credits, marks: h.marks, beskar: h.beskar };
  const funds = balanceText(held);
  const todayKills = h.day === today(now) ? h.dailyKills : 0;
  return (
    <section className="market">
      <div className="funds">{funds}</div>
      {message && <div role="status">{message}</div>}
      {page === "My Gear" && (
        <>
          <Loadouts h={h} />
          <h2>Equipped loadout · Power {power(h)}</h2>
          <p>Open an item to upgrade, infuse or reroll it at the workbench.</p>
          {slots.map((name, i) => {
            const g = equipped(h, i);
            return g ? (
              <Item key={i} g={g} h={h} run={run} />
            ) : (
              <button
                key={i}
                className="row"
                onClick={() => go("My Inventory")}
              >
                <ItemIcon {...iconOf({ name: "", slot: i, tier: 0 })} empty />
                <span>
                  Standard issue
                  <small>{name} · Choose from the Cargo Hold</small>
                </span>
              </button>
            );
          })}
          <button className="row" onClick={() => go("My Inventory")}>
            <ItemIcon kind="speeder" empty={h.bike === -1} />
            Bike · {h.bike === -1 ? "None equipped" : bikes[h.bike].name}
          </button>
          <button className="create" onClick={() => go("My Inventory")}>
            Open Cargo Hold
          </button>
        </>
      )}
      {page === "My Inventory" && (
        <>
          <Loadouts h={h} />
          <Salvage h={h} run={run} />
          <h2>
            Power {power(h)} · K/D {h.wins}/{h.deaths}
          </h2>
          <HeroStats h={h} />
          <button className="row" onClick={() => go("The Slicer")}>
            <ContrabandIcon
              tier={Math.max(
                0,
                h.boxes.findLastIndex((n) => n),
              )}
            />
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
              <ItemIcon kind="speeder" />
              <span>
                {bikes[i].name} · {h.bike === i ? "Park" : "Equip"}
                <Perks perks={bikes[i].perks} />
              </span>
            </button>
          ))}
        </>
      )}
      {page === "The Slicer" && (
        <>
          <section className="bulk">
            <h2>Bulk Decrypt · {decodeLimit} at a time max</h2>
            <div className="bulk-bar">
              {shades.map((shade, i) => (
                <button
                  key={shade}
                  data-shade={i}
                  style={{ background: fills[i] }}
                  aria-label={"Bulk decrypt " + shade + " · " + h.boxes[i]}
                  disabled={!h.boxes[i] || i > rarityCap(h.level)}
                  onClick={() => run(decode(i, decodeLimit))}
                >
                  {shade}
                  <small>{h.boxes[i].toLocaleString("en-US")}</small>
                </button>
              ))}
            </div>
          </section>
          {decoded.length > 0 && (
            <>
              <h2>Decrypted · {decoded.length}</h2>
              {decoded.map((g) => (
                <div className="stock" key={g.id}>
                  <GearLine
                    g={g}
                    note={
                      "Power " +
                      itemPower(g) +
                      (h.mail.some((m) => m.id === g.id)
                        ? " · Holo-Courier"
                        : "")
                    }
                  />
                </div>
              ))}
            </>
          )}
          <h2>
            Decrypt · {h.contraband} sealed · Power {power(h)}
          </h2>
          {!h.contraband && (
            <p>
              No Sealed Contraband. Win patrols and hunt bosses to find some.
            </p>
          )}
          {rarity.map(
            (name, i) =>
              h.boxes[i] > 0 && (
                <div className="stock deal" key={name}>
                  <div className="item-row">
                    <ContrabandIcon tier={i} />
                    <div className="item-copy">
                      Sealed Contraband ({shades[i]}) ({h.boxes[i]})
                      <small>
                        {rolls[i]} perks
                        {i > rarityCap(h.level) &&
                          " · Unlocks at Lv " + gates[i]}
                      </small>
                    </div>
                  </div>
                  <button
                    disabled={i > rarityCap(h.level)}
                    onClick={() => run(decode(i))}
                  >
                    Decode
                  </button>
                </div>
              ),
          )}
          <button
            className="create"
            disabled={!ready}
            onClick={() => run(decode())}
          >
            {ready > decodeLimit ? "Decode next " + decodeLimit : "Decode all"}
          </button>
          <p>
            Level, equipped gear Power and K/D increase Power and improve perk
            rolls. Weapon Power raises attack. Armor, helmet and cloak Power
            increase HP and defense. Excess stats scale down at low levels.
            Extra gear goes to the Holo-Courier.
          </p>
          <button className="row" onClick={() => go("My Inventory")}>
            Gear Workbench · upgrades and infusion · {h.salvage} parts ›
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
          {!left && h.chips > 0 && (
            <button className="row" onClick={() => run(resetScan)}>
              Use reset chip · {h.chips} held ›
            </button>
          )}
          {left > 0 && (h.scans[address(h.place)] ?? 0) >= 6 && (
            <p>
              Deep signals pay 6,000 Cr, 400 LP or Rare and Legendary Contraband
              before bonuses.
            </p>
          )}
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
            <div key={g.id} className="stock">
              <GearLine g={g} />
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
      {page === vendors[3] && (
        <p>
          Status for this hero, with no combat bonus. Titles show on the Hub and
          in Comms, and emblems sit beside your name.
        </p>
      )}
      {page === vendors[8] && (
        <p>
          Mos Eisley only, from Level {quartermasterLevel}. Spending LP never
          locks a sector. Reset chips held · {h.chips}
        </p>
      )}
      {page === vendors[9] && (
        <p>
          Scrap gear in My Inventory for parts. Bacta Reserves · {h.bacta}/
          {maxBacta}
        </p>
      )}
      {[vendors[4], vendors[8], vendors[9]].includes(page) &&
        (Object.keys(boostNames) as (keyof typeof boostNames)[]).map(
          (k) =>
            h.boosts[k] > now && (
              <p key={k}>
                {boostNames[k]} · {Math.ceil((h.boosts[k] - now) / 60000)} min
                left
              </p>
            ),
        )}
      {offers(h)
        .filter((o) => o.vendor === page)
        .map((o) => (
          <div className="stock deal" key={o.name}>
            <div className="item-row">
              {o.crate === undefined ? (
                <ItemIcon {...o.icon} />
              ) : (
                <ContrabandIcon tier={o.crate} />
              )}
              <div className="item-copy">
                {o.name}
                {o.perks?.length ? (
                  <Perks perks={o.perks} />
                ) : (
                  <small>{o.detail}</small>
                )}
              </div>
            </div>
            {o.owned && o.vendor === vendors[3] && o.name !== "Twin Suns" ? (
              <button
                onClick={() =>
                  run(wear(cosmetics.findIndex((c) => c.name === o.name)))
                }
              >
                {worn(
                  h,
                  cosmetics.findIndex((c) => c.name === o.name),
                )
                  ? "Remove"
                  : "Equip"}
              </button>
            ) : (
              <button
                disabled={!available(h, o)}
                onClick={() => run(buy(o.name))}
              >
                {o.owned
                  ? "Owned"
                  : h.level < o.level
                    ? "Lv " + o.level
                    : o.blocked || priceText(o.price)}
              </button>
            )}
          </div>
        ))}
      {page === vendors[7] && <Hangar h={h} run={run} />}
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
