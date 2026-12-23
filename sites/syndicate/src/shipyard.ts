import type { Hero } from "./hero";
import { pay, type Price } from "./wallet.ts";

// Permanent ship modules. Bonuses are per tier.
export const hyperdrive = 0,
  generator = 1,
  cargo = 2,
  targeting = 3;
export const maxTier = 5;
export const shipyardLevel = 5;
export const modules = [
  {
    name: "Hyperdrive",
    effect: (t: number) => `−${2 * t}s Flee recovery · +${3 * t}% LP`,
  },
  { name: "Shield Generator", effect: (t: number) => `+${2 * t}% Max HP` },
  {
    name: "Cargo Hold",
    effect: (t: number) => `+${3 * t}% Contraband drop rate`,
  },
  {
    name: "Targeting Array",
    effect: (t: number) => `+${3 * t}% damage to bosses`,
  },
];
export const modulePrices: Price[] = [
  { credits: 5000, lp: 500 },
  { credits: 40000, lp: 3000 },
  { credits: 200000, lp: 15000 },
  { credits: 750000, lp: 40000 },
  { credits: 2000000, lp: 100000 },
];
export const hasShip = (h: Hero) =>
  h.inventory.some((x) =>
    ["Starship", "Z-95", "YT-1300", "Firespray", "Mandalorian Fang"].includes(
      x,
    ),
  );
export function install(i: number) {
  return (h: Hero): string | false => {
    const tier = h.modules[i];
    if (
      !modules[i] ||
      tier >= maxTier ||
      h.level < shipyardLevel ||
      !hasShip(h) ||
      !pay(h, modulePrices[tier])
    )
      return false;
    h.modules[i]++;
    return (
      modules[i].name +
      " Tier " +
      (tier + 1) +
      " • " +
      modules[i].effect(tier + 1)
    );
  };
}
