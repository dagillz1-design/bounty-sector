import { useState } from "react";
import { useClock } from "./Events";
import { factionRedLevel, topRankLevel } from "./progression";
import { useAccount, type Hero } from "./store";
import { bikes, slots } from "./loot";
import { catalogItem, iconOf } from "./data/lootCatalog";
import { ItemIcon, ItemTag } from "./components/ItemIcon";
import { Perks, signatureText } from "./components/Perks";
import {
  factions,
  stock,
  rank,
  ranks,
  maxRep,
  repLimit,
  thresholds,
  pledge,
  redeemStock,
  rewardKey,
  medals,
  milestones,
} from "./syndicates";

export function Affiliations({ h, triumphs }: { h: Hero; triumphs: boolean }) {
  const now = useClock(),
    { heroes, transact, claimBadge } = useAccount();
  const [shop, set] = useState(false),
    [msg, say] = useState("");
  const values = triumphs ? milestones(heroes, now) : [];
  const wait = Math.max(0, Math.ceil((h.pledgeUntil - now) / 1000));
  const active = factions[h.faction];
  function run(fn: (x: Hero) => string | false) {
    let result: string | false = false;
    if (transact((x) => (result = fn(x)))) say(String(result));
  }
  if (triumphs)
    return (
      <section className="market">
        <div className="funds">
          Account · {h.badges.length} / 4 claimed · {h.beskar} Beskar
        </div>
        {msg && <div role="status">{msg}</div>}
        <p>
          Claim once for 5 Beskar on this hero. Titles and permanent bonuses
          apply across your roster.
        </p>
        {medals.map(({ goal, label, title, bonus }, i) => {
          const taken = h.badges.includes(i),
            value = Math.min(goal, values[i]);
          return (
            <div className="stock" key={title}>
              <strong className="text-amber-300">{title}</strong>
              <p>
                {label} · {value} / {goal}
              </p>
              <progress max={goal} value={value} />
              {i === 2 && (
                <small>
                  Deal 2% of a boss’s HP or land 25 attacks to qualify. Each
                  defeated hourly boss counts once, even if hunters finish it
                  while you’re away.
                </small>
              )}
              <div className="actions">
                <small>+1% {bonus}</small>
                {taken ? (
                  <button
                    onClick={() =>
                      run((x) => {
                        x.titleId = x.titleId === i ? -1 : i;
                        // A bought title would hide the Triumph just chosen.
                        x.honor = -1;
                        return x.titleId === -1
                          ? "Title removed"
                          : title + " equipped";
                      })
                    }
                  >
                    {h.titleId === i ? "Remove title" : "Equip title"}
                  </button>
                ) : (
                  <button
                    disabled={value < goal}
                    onClick={() => {
                      if (claimBadge(i)) say(title + " equipped · +5 Beskar");
                    }}
                  >
                    Claim
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    );
  return (
    <section className="market">
      <div className="stock actions">
        {["Allegiance", "Quartermaster"].map((name, i) => (
          <button
            key={name}
            aria-pressed={shop === !!i}
            style={{ background: shop === !!i ? "#1b6293" : "#141d2c" }}
            onClick={() => {
              set(!!i);
              say("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {msg && (
        <div role="status" style={{ top: 0 }}>
          {msg}
        </div>
      )}
      {shop ? (
        <>
          <h2>{active?.name ?? "Quartermaster"}</h2>
          {!active ? (
            <p>Pledge allegiance to open your faction’s stock.</p>
          ) : (
            <>
              <p>
                Rank {rank(h.rep[h.faction])} · Claim each reward once. Full
                inventory sends gear to the Holo-Courier.
              </p>
              {stock[h.faction].map(({ name, slot, bike }, i) => {
                const taken = h.rewards.includes(rewardKey(h.faction, i)),
                  early = bike === undefined && h.level < factionRedLevel,
                  locked = early || rank(h.rep[h.faction]) < thresholds[i],
                  icon = iconOf({ name, slot, tier: 4 }),
                  own = catalogItem(name)?.signature;
                return (
                  <div className="stock" key={name}>
                    <div className="item-row">
                      {bike === undefined ? (
                        <ItemIcon {...icon} />
                      ) : (
                        <ItemIcon kind="speeder" />
                      )}
                      <div className="item-copy">
                        <strong
                          style={{
                            color: bike === undefined ? "#ff7979" : "#ffd675",
                          }}
                        >
                          {name}
                        </strong>{" "}
                        {bike === undefined && <ItemTag tag={icon.tag} />}
                        <small>
                          {bike === undefined
                            ? "Red Beskar · " + slots[slot] + " · 8 perks"
                            : "Speeder"}
                        </small>
                        <Perks
                          perks={bike === undefined ? [] : bikes[bike].perks}
                          extra={own && signatureText(own)}
                        />
                      </div>
                    </div>
                    <button
                      disabled={taken || locked}
                      onClick={() => run((x) => redeemStock(x, i))}
                    >
                      {taken
                        ? "Claimed"
                        : locked
                          ? "Requires rank " +
                            thresholds[i] +
                            (early ? " and Lv " + factionRedLevel : "")
                          : "Claim"}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </>
      ) : (
        <>
          <p>
            Earn 10 rep per patrol win, 20 for Tier IV, 30 for Tier V and 25 per
            bounty claim. Switching keeps your ranks and starts a 24-hour
            cooldown.
          </p>
          <div className="funds">
            {wait
              ? "Switch in " +
                [Math.floor(wait / 3600), Math.floor(wait / 60) % 60, wait % 60]
                  .map((n) => String(n).padStart(2, "0"))
                  .join(":")
              : "Allegiance available"}
          </div>
          {factions.map(({ name, bonus, stock }, i) => {
            const current = h.faction === i,
              rep = h.rep[i],
              from = ranks[rank(rep) - 1],
              to = ranks[rank(rep)] ?? maxRep;
            return (
              <div
                key={name}
                className="stock"
                style={{
                  borderLeft: current ? "3px solid #40dab7" : undefined,
                }}
              >
                <div className="actions">
                  <strong className="text-amber-300">{name}</strong>Rank{" "}
                  {rank(rep)}
                </div>
                <p>{bonus}</p>
                <small>{stock}</small>
                <progress
                  value={rep === maxRep ? 1 : rep - from}
                  max={rep === maxRep ? 1 : to - from}
                />
                <div className="actions">
                  <small>
                    {rep === maxRep
                      ? "Max rank"
                      : rep >= repLimit(h.level)
                        ? "Rank 10 opens at Lv " + topRankLevel
                        : rep.toLocaleString("en-US") +
                          " / " +
                          to.toLocaleString("en-US") +
                          " rep"}
                  </small>
                  <button
                    disabled={current || !!wait}
                    onClick={() => {
                      if (
                        confirm("Pledge to " + name + " for at least 24 hours?")
                      )
                        run((x) => pledge(x, i));
                    }}
                  >
                    {current ? "Pledged" : "Pledge"}
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}
