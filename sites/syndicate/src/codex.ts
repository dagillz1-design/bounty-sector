import type { Hero } from "./hero";
import {
  endgameItems,
  factionItems,
  iconOf,
  openItems,
  type Archetype,
  type Tag,
} from "./data/lootCatalog";
import { cosmetics } from "./cosmetics";
import { describe, offers } from "./economy";
import { gates, factionRedLevel } from "./progression";
import {
  bikes,
  endgameShare,
  exclusiveChance,
  rarity,
  sets,
  slots,
} from "./loot";
import { factions, stock, thresholds } from "./syndicates";
import { planets } from "./world";
import { priceText } from "./wallet";

export type CatalogEntry = {
  name: string;
  detail: string;
  source: string;
  tier?: number;
  icon: { kind: Archetype; tier?: number; tag?: Tag };
  crate?: number;
};
const flavor = (name: string) =>
  factionItems.find((i) => i.name === name)?.flavorText;
const odds = (share: number) =>
  [exclusiveChance[3], exclusiveChance[5]]
    .map((n) => +(n * share * 100).toFixed(1) + "%")
    .join(" to ") + " per kill";
// Every named item, read from the tables the game itself uses.
export function codex(h: Hero): CatalogEntry[] {
  return [
    ...sets.flatMap((set, i) =>
      set.pieces.map((piece, slot) => ({
        name: piece.name,
        detail: `${slots[slot]} · ${piece.perk}: ${describe([piece.stat])} · ${set.name} set`,
        source: `${planets[set.planet].name} · Lv 99 · ${odds(1 - endgameShare)}`,
        tier: 4,
        icon: iconOf({ name: piece.name, slot, tier: 4, set: i }),
      })),
    ),
    ...openItems.map((item) => ({
      name: item.name,
      detail: `${slots[item.slot]} · ${item.flavorText}`,
      source: `${rarity[item.rarity]} Contraband · Lv ${item.minLevel}`,
      tier: item.rarity,
      icon: iconOf({ ...item, tier: item.rarity }),
    })),
    ...endgameItems.map((item) => ({
      name: item.name,
      detail: `${slots[item.slot]} · ${item.flavorText}`,
      source: `Coruscant Level 1313 and The Maw · Lv 99 · ${odds(endgameShare)}`,
      tier: 4,
      icon: iconOf({ ...item, tier: 4 }),
    })),
    ...stock.flatMap((items, i) =>
      items.map(({ name, slot, bike }, j) => ({
        name,
        detail:
          bike === undefined
            ? `${slots[slot]} · ${flavor(name) ?? rarity[4] + " · 8 perks"}`
            : `Speeder bike · ${describe(bikes[bike].perks)}`,
        source:
          `${factions[i].name} Quartermaster · Rank ${thresholds[j]}` +
          (bike === undefined ? ` · Lv ${factionRedLevel}` : ""),
        tier: bike === undefined ? 4 : undefined,
        icon:
          bike === undefined
            ? iconOf({ name, slot, tier: 4 })
            : { kind: "speeder" as const },
      })),
    ),
    ...offers(h)
      .filter((o) => !cosmetics.some((c) => c.name === o.name))
      .map((o) => ({
        name: o.name,
        detail: o.detail,
        icon: o.icon,
        crate: o.crate,
        source:
          `${o.vendor} · ${priceText(o.price)}` +
          (o.level > 1 ? ` · Lv ${o.level}` : ""),
      })),
    ...cosmetics.map((c) => ({
      name: c.name,
      detail: c.kind === "title" ? "Title" : "Emblem " + c.glyph,
      icon: { kind: "insignia" as const },
      source: "Limited Emblems · " + priceText(c.price),
    })),
  ];
}
export const rarityGuide = rarity.map((name, tier) => ({
  name,
  tier,
  level: gates[tier],
}));
