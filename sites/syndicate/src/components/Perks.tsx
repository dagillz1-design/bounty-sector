import { sets, signature, type Gear, type Perk, type Stat } from "../loot";
import type { Signature } from "../data/lootCatalog";
import "./icons.css";

// Cr already means Credits everywhere in the game, so critical chance is Crit.
const short: Record<Stat, string> = {
  HP: "HP",
  Attack: "Atk",
  Defense: "Def",
  Credits: "Cr",
  XP: "XP",
  Crit: "Crit",
  Evade: "Ev",
};
const label = ([key, v]: Perk) =>
  (v > 0 ? "+" : "") + v + (key === "Defense" ? " " : "% ") + short[key];
export function Perks({
  perks,
  extra = [],
}: {
  perks: Perk[];
  extra?: string[];
}) {
  return (
    <span className="perks">
      {perks.map((perk, i) => (
        <span key={i}>{label(perk)}</span>
      ))}
      {extra.map((text) => (
        <span key={text} className="signature">
          {text}
        </span>
      ))}
    </span>
  );
}
export const signatureText = ({ stats, lp, drop }: Signature) => [
  ...stats.map(label),
  ...(lp ? ["+" + lp + "% LP"] : []),
  ...(drop ? ["+" + drop + "% Contraband"] : []),
];
// Rolled perks, then the gold ones only exclusives have.
export function GearPerks({ g }: { g: Gear }) {
  const own =
    g.set === undefined
      ? signature(g)
      : { stats: [sets[g.set].pieces[g.slot].stat] };
  return (
    <Perks
      perks={g.perks}
      extra={[
        ...(g.training ? ["1 Attack · fixed damage"] : []),
        ...(own ? signatureText(own) : []),
      ]}
    />
  );
}
