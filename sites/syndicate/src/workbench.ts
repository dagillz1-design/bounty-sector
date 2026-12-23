import type { Hero } from "./store";
import type { Transaction } from "./economy";
import {
  capacity,
  equipped,
  slots,
  itemPower,
  rollPerk,
  type Gear,
} from "./loot.ts";

export type Preset = {
  ids: (number | null)[];
  bike: number;
  spec: Hero["spec"];
};
export const labels = ["Farm", "Boss DPS", "Tank"];
export const snapshot = (h: Hero): Preset => ({
  ids: slots.map((_, i) => equipped(h, i)?.id ?? null),
  bike: h.bike,
  spec: h.spec,
});
export const matches = (h: Hero, p: Preset) =>
  p.bike === h.bike &&
  p.spec === h.spec &&
  p.ids.every((id, i) => id === (equipped(h, i)?.id ?? null));
export const presetNames = (h: Hero, id: number) =>
  labels.filter((_, i) => h.presets[i]?.ids.includes(id));
export const expendable = (h: Hero, g: Gear) =>
  !g.locked && !g.equipped && !presetNames(h, g.id).length;
export function preset(
  i: number,
  action: "save" | "load" | "clear",
): Transaction {
  return (h) => {
    if (!labels[i]) return false;
    const p = h.presets[i];
    if (action === "save") h.presets[i] = snapshot(h);
    else if (!p) return false;
    else if (action === "clear") h.presets[i] = null;
    else {
      if (
        p.ids.some(
          (id, slot) =>
            id !== null && !h.gear.some((g) => g.slot === slot && g.id === id),
        ) ||
        (p.bike !== -1 && !h.bikes.includes(p.bike))
      )
        return false;
      for (const g of h.gear) g.equipped = p.ids[g.slot] === g.id;
      h.bike = p.bike;
      if (h.spec !== p.spec) h.burst = 0;
      h.spec = p.spec;
    }
    return (
      labels[i] +
      " • " +
      { save: "Saved", load: "Equipped", clear: "Cleared" }[action]
    );
  };
}
export const parts = (g: Gear) => [1, 2, 4, 6, 8][g.tier];
export const scrapCredits = (g: Gear) => Math.ceil(g.value / 2);
export function scrap(filter: { id: number } | { tier: 0 | 1 }): Transaction {
  return (h) => {
    const items = h.gear.filter(
      (g) =>
        ("id" in filter ? g.id === filter.id : g.tier === filter.tier) &&
        expendable(h, g),
    );
    if (!items.length) return false;
    const credits = items.reduce((s, g) => s + scrapCredits(g), 0);
    const amount = items.reduce((s, g) => s + parts(g), 0);
    if ("tier" in filter) h.scrapped = items;
    h.gear = h.gear.filter((g) => !items.includes(g));
    h.credits += credits;
    h.salvage += amount;
    return (
      "Scrapped " +
      items.length +
      " • +" +
      credits +
      " Cr • +" +
      amount +
      " parts"
    );
  };
}
export const cost = (g: Gear) => ({
  credits: 50 * g.tier * (1 + (g.mod?.count ?? 0)),
  parts: g.tier,
});
export function reroll(id: number, index: number): Transaction {
  return (h) => {
    const g = h.gear.find((x) => x.id === id);
    if (
      !g ||
      g.locked ||
      g.tier < 2 ||
      !g.perks[index] ||
      (g.mod && g.mod.index !== index)
    )
      return false;
    const price = cost(g);
    if (h.credits < price.credits || h.salvage < price.parts) return false;
    h.credits -= price.credits;
    h.salvage -= price.parts;
    g.rating = itemPower(g);
    const [old, v] = g.perks[index];
    const next = rollPerk(g.tier, h, old);
    g.perks[index] = next;
    g.mod = { index, count: (g.mod?.count ?? 0) + 1 };
    return old + " +" + v + "% → " + next[0] + " +" + next[1] + "%";
  };
}
export const donorFor = (h: Hero, g: Gear, d: Gear) =>
  d.slot === g.slot && itemPower(d) > itemPower(g) && expendable(h, d);
export function infuse(id: number, donor: number): Transaction {
  return (h) => {
    const g = h.gear.find((x) => x.id === id),
      d = h.gear.find((x) => x.id === donor);
    if (!g || g.locked || !d || !donorFor(h, g, d)) return false;
    g.rating = itemPower(d);
    h.gear = h.gear.filter((x) => x !== d);
    return g.name + " infused • Power " + g.rating;
  };
}

export function undoCost(h: Hero) {
  const credits = h.scrapped.reduce((s, g) => s + scrapCredits(g), 0);
  const salvage = h.scrapped.reduce((s, g) => s + parts(g), 0);
  return {
    credits,
    salvage,
    available: credits <= h.credits && salvage <= h.salvage,
  };
}
export const undoScrap: Transaction = (h) => {
  const { credits, salvage, available } = undoCost(h);
  if (!available || !h.scrapped.length) return false;
  const count = h.scrapped.length;
  h.credits -= credits;
  h.salvage -= salvage;
  const overflow = h.scrapped.splice(capacity - h.gear.length);
  h.gear.push(...h.scrapped);
  if (overflow.length) h.mail = [...overflow, ...h.mail];
  h.scrapped = [];
  return (
    "Restored " +
    count +
    " items" +
    (overflow.length ? " • " + overflow.length + " sent to Holo-Courier" : "")
  );
};
