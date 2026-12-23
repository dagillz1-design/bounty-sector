import { useState } from "react";
import { Check, Lock, Wrench } from "lucide-react";
import { useAccount, type Hero } from "./store";
import {
  bikes,
  colors,
  power,
  equipped,
  rollBonus,
  itemPower,
  maxPlus,
  plusPercent,
  plusStats,
  slots,
  type Gear,
} from "./loot";
import type { Transaction } from "./economy";
import { iconOf } from "./data/lootCatalog";
import { ItemIcon } from "./components/ItemIcon";
import {
  undoCost,
  undoScrap,
  cost,
  donorFor,
  expendable,
  infuse,
  infusionCost,
  upgradable,
  upgrade,
  upgradeCost,
  labels,
  matches,
  parts,
  preset,
  presetNames,
  reroll,
  scrap,
  scrapCredits,
} from "./workbench";
import { affordable, priceText } from "./wallet";
import "./workbench.css";
type Props = { h: Hero; run: (t: Transaction) => void };

export function Loadouts({ h }: { h: Hero }) {
  const transact = useAccount((s) => s.transact);
  const [editing, edit] = useState(false);
  return (
    <section className="kits">
      <div className="kit-label">
        <strong>Loadouts</strong>
        <button onClick={() => edit(!editing)}>
          {editing ? "Done" : "Manage"}
        </button>
      </div>
      <div className="kit-grid">
        {labels.map((name, i) => {
          const p = h.presets[i],
            on = p && matches(h, p);
          return (
            <button
              key={i}
              aria-pressed={!!on}
              onClick={() => transact(preset(i, p ? "load" : "save"))}
            >
              <b>{name}</b>
              <small>
                {on ? (
                  <>
                    <Check size={13} /> Active
                  </>
                ) : p ? (
                  "Equip"
                ) : (
                  "+ Save"
                )}
              </small>
            </button>
          );
        })}
      </div>
      {editing && (
        <>
          <p>
            Save your equipped gear, bike and subclass. Tap a saved preset to
            equip it.
          </p>
          {labels.map((name, i) => {
            const p = h.presets[i];
            return (
              <div key={i} className="kit-edit">
                {p && (
                  <div className="icon-strip">
                    {p.ids.map((id, j) => {
                      const g = h.gear.find((g) => g.id === id);
                      return g ? (
                        <ItemIcon key={j} {...iconOf(g)} />
                      ) : (
                        <ItemIcon
                          key={j}
                          {...iconOf({ name: "", slot: j, tier: 0 })}
                          empty
                        />
                      );
                    })}
                  </div>
                )}
                <div>
                  {name}
                  <small>
                    {p
                      ? [
                          p.spec,
                          bikes[p.bike]?.name ?? "No bike",
                          ...p.ids.map((id, j) =>
                            id === null
                              ? "Standard " + slots[j]
                              : h.gear
                                  .filter((g) => g.id === id)
                                  .map(
                                    (g) =>
                                      g.name +
                                      " #" +
                                      id +
                                      " (P" +
                                      itemPower(g) +
                                      ")",
                                  )
                                  .join(""),
                          ),
                        ].join(" · ")
                      : "Empty"}
                  </small>
                </div>
                <button
                  onClick={() => {
                    if (
                      !p ||
                      confirm("Overwrite " + name + " with current equipment?")
                    )
                      transact(preset(i, "save"));
                  }}
                >
                  {p ? "Replace" : "Save"}
                </button>
                {p && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Clear " +
                            name +
                            "? Its items will lose this preset’s protection.",
                        )
                      )
                        transact(preset(i, "clear"));
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

export function Salvage({ h, run }: Props) {
  const undo = undoCost(h);
  return (
    <div className="stock salvage">
      <strong>
        <Wrench size={16} /> Workbench
      </strong>{" "}
      · {h.salvage} Salvage Parts
      <small>
        Scrap covers all slots, even hidden items. Equipped, locked and preset
        gear is protected.
      </small>
      <div className="actions">
        {([0, 1] as const).map((tier) => {
          const items = h.gear.filter(
            (g) => g.tier === tier && expendable(h, g),
          );
          return (
            <button
              key={tier}
              style={{ color: colors[tier] }}
              disabled={!items.length}
              onClick={() => run(scrap({ tier }))}
            >
              Scrap All {tier ? "Green" : "White"} ({items.length})
              <small>
                +{items.reduce((n, g) => n + scrapCredits(g), 0)} Cr · +
                {items.length * (tier + 1)} parts
              </small>
            </button>
          );
        })}
      </div>
      {!!h.scrapped.length && (
        <>
          <button disabled={!undo.available} onClick={() => run(undoScrap)}>
            Undo last bulk scrap · {h.scrapped.length} items
          </button>
          <small>
            Returns {undo.credits} Cr and {undo.salvage} parts. Available until
            the next bulk scrap.
          </small>
        </>
      )}
    </div>
  );
}
export function Bench({ h, g, run }: Props & { g: Gear }) {
  const [index, select] = useState(0),
    [source, pick] = useState(0);
  const donors = h.gear.filter((d) => donorFor(h, g, d)),
    d = donors.find((x) => x.id === source);
  const price = cost(g),
    slot = g.mod?.index ?? index;
  const worn = equipped(h, g.slot);
  const other = power(h) - (worn ? itemPower(worn) : 0);
  const before = other + itemPower(g),
    after = other + (d ? itemPower(d) : 0);
  const capped = rollBonus(before) === 7;
  const gain = (plus: number) =>
    plusStats(g, plus)
      .map(
        ([key, v]) =>
          "+" + v.toFixed(1) + (key === "Defense" ? " " : "% ") + key,
      )
      .join(" · ");
  const upgradePrice = upgradeCost(g),
    fee = d && infusionCost(g, itemPower(d));
  const protectedBy = presetNames(h, g.id);
  return (
    <div className="bench">
      {protectedBy.length > 0 && (
        <small>Saved in {protectedBy.join(", ")}</small>
      )}
      <button
        disabled={!expendable(h, g)}
        onClick={() => {
          if (
            confirm(
              "Scrap " +
                g.name +
                (g.plus ? " +" + g.plus + " and its upgrades" : "") +
                " permanently?",
            )
          )
            run(scrap({ id: g.id }));
        }}
      >
        Scrap · +{scrapCredits(g)} Cr · +{parts(g)} parts
      </button>
      {g.locked ? (
        <small>Unlock to modify, scrap or sell.</small>
      ) : (
        <>
          {g.tier >= 2 && (
            <>
              <h3>Reroll 1 perk</h3>
              <small>
                {g.mod
                  ? "Only perk " +
                    (slot + 1) +
                    " can change · " +
                    g.mod.count +
                    " rerolled"
                  : "The first reroll permanently locks every other perk."}
              </small>
              {g.perks.map(([key, v], i) => (
                <button
                  key={i}
                  aria-pressed={slot === i}
                  disabled={!!g.mod && slot !== i}
                  onClick={() => select(i)}
                >
                  {i + 1} · {key} +{v}%{" "}
                  {slot === i ? (
                    <Check size={16} />
                  ) : g.mod ? (
                    <Lock size={14} />
                  ) : null}
                </button>
              ))}
              <button
                className="forge"
                disabled={h.credits < price.credits || h.salvage < price.parts}
                onClick={() => {
                  if (
                    g.mod ||
                    confirm(
                      "Replace perk " +
                        (slot + 1) +
                        " and permanently lock all other perks?",
                    )
                  )
                    run(reroll(g.id, slot));
                }}
              >
                Reroll · {price.credits.toLocaleString("en-US")} Cr +{" "}
                {price.parts} parts
              </button>
              <small>
                Available · {h.credits.toLocaleString("en-US")} Cr · {h.salvage}{" "}
                parts
              </small>
            </>
          )}
          {g.tier >= 2 && !g.training && (
            <>
              <h3>
                Gear upgrade · +{g.plus ?? 0} / +{maxPlus}
              </h3>
              <small>
                Raises this item’s base stats by {plusPercent}% per step, above
                the gear caps.
                {!!g.plus && " Now " + gain(g.plus) + "."}
              </small>
              {upgradable(g) ? (
                <>
                  <small>
                    At +{(g.plus ?? 0) + 1} · {gain((g.plus ?? 0) + 1)}
                  </small>
                  <button
                    className="forge"
                    disabled={!affordable(h, upgradePrice)}
                    onClick={() => run(upgrade(g.id))}
                  >
                    Upgrade · {priceText(upgradePrice)}
                  </button>
                  <small>
                    Available · {h.credits.toLocaleString("en-US")} Cr ·{" "}
                    {h.salvage} parts · {h.beskar} Beskar
                  </small>
                </>
              ) : (
                <small>Fully upgraded</small>
              )}
            </>
          )}
          <h3>Power infusion</h3>
          <small>
            Sacrifice a stronger {slots[g.slot]} to raise this item’s Power,
            which sets its base stats and future rolls. Perks and upgrades stay
            the same. The fee doubles every 25 Power.
          </small>
          {donors.length ? (
            <>
              <select
                aria-label="Infusion donor"
                value={d?.id ?? 0}
                onChange={(e) => pick(Number(e.target.value))}
              >
                <option value={0}>Choose sacrifice</option>
                {donors.map((x) => (
                  <option key={x.id} value={x.id}>
                    #{x.id} {x.name} · Power {itemPower(x)}
                  </option>
                ))}
              </select>
              {d && (
                <>
                  <small>
                    Hero Power now {power(h)} · With this item {before} →{" "}
                    {after}
                    <br />
                    Roll bonus +{rollBonus(before)} → +{rollBonus(after)} ·{" "}
                    {capped
                      ? "Maximum reached. No loot improvement."
                      : rollBonus(after) === 7
                        ? "Maximum reached"
                        : "Next bonus at " +
                          32 * (rollBonus(after) + 1) ** 2 +
                          " Power"}
                  </small>
                  <small>
                    {d.perks.map(([s, v]) => s + " +" + v + "%").join(" · ")}
                  </small>
                  <button
                    className="forge"
                    disabled={!affordable(h, fee!)}
                    onClick={() => {
                      if (
                        confirm(
                          (rollBonus(before) === rollBonus(after)
                            ? "No immediate roll bonus. "
                            : "") +
                            "Destroy #" +
                            d.id +
                            " " +
                            d.name +
                            " to infuse #" +
                            g.id +
                            " " +
                            g.name +
                            " for " +
                            priceText(fee!) +
                            "?",
                        )
                      ) {
                        run(infuse(g.id, d.id));
                        pick(0);
                      }
                    }}
                  >
                    Infuse · Power {itemPower(g)} → {itemPower(d)} ·{" "}
                    {priceText(fee!)}
                  </button>
                </>
              )}
            </>
          ) : (
            <small>
              No eligible donor. Equipped, locked and preset gear is protected.
            </small>
          )}
        </>
      )}
    </div>
  );
}
