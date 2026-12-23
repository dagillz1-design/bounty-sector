import type { Hero } from "./hero";
import { medals } from "./syndicates.ts";
import type { Price } from "./wallet.ts";

// Pure status. Saves store indexes, so only add to the end of this list.
export const cosmetics: {
  kind: "title" | "emblem";
  name: string;
  glyph?: string;
  price: Price;
}[] = [
  {
    kind: "title",
    name: "Rim Magnate",
    price: { credits: 500000, beskar: 50 },
  },
  {
    kind: "title",
    name: "Shadow Broker",
    price: { credits: 1500000, beskar: 100 },
  },
  {
    kind: "title",
    name: "Beskar Baron",
    price: { credits: 3000000, beskar: 175 },
  },
  {
    kind: "title",
    name: "Legend of the Outer Rim",
    price: { credits: 5000000, beskar: 250 },
  },
  {
    kind: "emblem",
    name: "Hunter's Star",
    glyph: "✪",
    price: { credits: 750000, beskar: 75 },
  },
  {
    kind: "emblem",
    name: "Crossed Sabers",
    glyph: "⚔",
    price: { credits: 2000000, beskar: 125 },
  },
  {
    kind: "emblem",
    name: "Kyber Crown",
    glyph: "♛",
    price: { credits: 5000000, beskar: 250 },
  },
];
type Style = Pick<Hero, "honor" | "titleId" | "crest" | "emblem">;
export const titleOf = (h: Style) =>
  cosmetics[h.honor]?.name ?? medals[h.titleId]?.title;
export const crestOf = (h: Style) =>
  cosmetics[h.crest]?.glyph ?? (h.emblem ? "☀" : "");
export const worn = (h: Hero, i: number) =>
  (cosmetics[i].kind === "title" ? h.honor : h.crest) === i;
export function wear(i: number) {
  return (h: Hero): string | false => {
    const item = cosmetics[i];
    if (!item || !h.cosmetics.includes(i)) return false;
    const next = worn(h, i) ? -1 : i;
    if (item.kind === "title") h.honor = next;
    else h.crest = next;
    return item.name + (next < 0 ? " removed" : " equipped");
  };
}
