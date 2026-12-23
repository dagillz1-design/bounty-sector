import type { Hero } from "./hero";
import { cosmetics } from "./cosmetics";
import { describe, offers } from "./economy";
import { gates, factionRedLevel } from "./progression";
import { bikes, exclusiveChance, rarity, sets, slots } from "./loot";
import { factions, stock, thresholds } from "./syndicates";
import { planets } from "./world";
import { priceText } from "./wallet";

export type CatalogEntry = {
  name: string;
  detail: string;
  source: string;
  tier?: number;
};
// Every named item, read from the tables the game itself uses.
export function lootCatalog(h: Hero): CatalogEntry[] {
  return [
    ...sets.flatMap((set) =>
      set.pieces.map((piece, slot) => ({
        name: piece.name,
        detail: `${slots[slot]} · ${piece.perk}: ${describe([piece.stat])} · ${set.name} set`,
        source: `${planets[set.planet].name} · Lv 99 · ${exclusiveChance[3] * 100}% to ${exclusiveChance[5] * 100}% per kill`,
        tier: 4,
      })),
    ),
    ...stock.flatMap((items, i) =>
      items.map(({ name, slot, bike }, j) => ({
        name,
        detail:
          bike === undefined
            ? `${slots[slot]} · ${rarity[4]} · 8 perks`
            : `Speeder bike · ${describe(bikes[bike].perks)}`,
        source:
          `${factions[i].name} Quartermaster · Rank ${thresholds[j]}` +
          (bike === undefined ? ` · Lv ${factionRedLevel}` : ""),
        tier: bike === undefined ? 4 : undefined,
      })),
    ),
    ...offers(h)
      .filter((o) => !cosmetics.some((c) => c.name === o.name))
      .map((o) => ({
        name: o.name,
        detail: o.detail,
        source:
          `${o.vendor} · ${priceText(o.price)}` +
          (o.level > 1 ? ` · Lv ${o.level}` : ""),
      })),
    ...cosmetics.map((c) => ({
      name: c.name,
      detail: c.kind === "title" ? "Title" : "Emblem " + c.glyph,
      source: "Limited Emblems · " + priceText(c.price),
    })),
  ];
}
export const rarityGuide = rarity.map((name, tier) => ({
  name,
  tier,
  level: gates[tier],
}));
