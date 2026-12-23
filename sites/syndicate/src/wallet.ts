import type { Hero } from "./hero";

// Everything a hero can spend, in one place.
export type Currency = "credits" | "marks" | "beskar" | "lp" | "salvage";
export type Price = Partial<Record<Currency, number>>;
const units: Record<Currency, string> = {
  credits: "Cr",
  lp: "LP",
  marks: "Marks",
  salvage: "Parts",
  beskar: "Beskar",
};
const entries = (price: Price) =>
  (Object.keys(units) as Currency[])
    .filter((key) => price[key])
    .map((key) => [key, price[key]!] as const);
export const affordable = (h: Hero, price: Price) =>
  entries(price).every(([key, amount]) => h[key] >= amount);
export function pay(h: Hero, price: Price) {
  if (!affordable(h, price)) return false;
  for (const [key, amount] of entries(price)) h[key] -= amount;
  // Tatooine sectors open on LP charted in total, so spending never locks one.
  h.lpSpent += price.lp ?? 0;
  return true;
}
export const priceText = (price: Price) =>
  entries(price)
    .map(([key, amount]) => amount.toLocaleString("en-US") + " " + units[key])
    .join(" + ");
// Balances keep zeroes, unlike prices.
export const balanceText = (held: Price) =>
  (Object.keys(units) as Currency[])
    .filter((key) => held[key] !== undefined)
    .map((key) => held[key]!.toLocaleString("en-US") + " " + units[key])
    .join(" · ");
