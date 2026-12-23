import { useEffect, useState } from "react";
import { iconOf } from "../data/lootCatalog";
import { colors, rarity, slots, type Gains, type Gear } from "../loot";
import { ContrabandIcon } from "./ContrabandIcon";
import { ItemIcon, ItemTag } from "./ItemIcon";
import { GearPerks } from "./Perks";

export function GearLine({ g, note }: { g: Gear; note?: string }) {
  const icon = iconOf(g);
  return (
    <div className="item-row">
      <ItemIcon {...icon} />
      <div className="item-copy">
        <span style={{ color: colors[g.tier] }}>{g.name}</span>{" "}
        <ItemTag tag={icon.tag} />
        <small>
          {slots[g.slot]}
          {note && " · " + note}
        </small>
        <GearPerks g={g} />
      </div>
    </div>
  );
}
export const found = ({ gear, boxes }: Gains) => gear.length + boxes.length > 0;
export function Drops({ drops, limit = 3 }: { drops: Gains; limit?: number }) {
  const extra = drops.gear.length - limit;
  return (
    <>
      {drops.gear.slice(0, limit).map((g) => (
        <GearLine key={g.id} g={g} />
      ))}
      {extra > 0 && <small>+{extra} more items</small>}
      {drops.boxes.map(({ tier, count }) => (
        <div className="item-row" key={tier}>
          <ContrabandIcon tier={tier} />
          <div className="item-copy">
            <span style={{ color: colors[tier] }}>
              {rarity[tier]} Sealed Contraband
            </span>
            <small>+{count} · Take to The Slicer</small>
          </div>
        </div>
      ))}
    </>
  );
}
// Quiet on screens that already list the same drops in place.
export function LootToast({ drops, quiet }: { drops: Gains; quiet: boolean }) {
  const [shown, show] = useState<Gains>();
  useEffect(() => {
    if (quiet || !found(drops)) return show(undefined);
    show(drops);
    const timer = setTimeout(() => show(undefined), 4000);
    return () => clearTimeout(timer);
  }, [drops]);
  return (
    <div role="status">
      {shown && !quiet && (
        <div className="drops toast">
          <Drops drops={shown} />
        </div>
      )}
    </div>
  );
}
