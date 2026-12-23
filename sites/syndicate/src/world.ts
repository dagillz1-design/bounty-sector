export const dunes = [
  "Moisture Farms",
  "Sandcrawler Wreck",
  "Beggar's Canyon",
  "The Docks",
  "Anchorhead Outskirts",
  "Tusken Camp",
  "Forgotten Ridge",
  "Sky Bridge",
  "Droid Rustyards",
  "Spice Refinery",
  "Sarlacc Pit",
  "Jabba's Palace",
];
const costs = [0, 0, 0, 0, 0, 75, 150, 225, 300, 500, 1000, 2000];
export type Region = {
  name: string;
  sites: string[];
  level?: number;
  item?: string;
};
export const planets: { name: string; regions: Region[] }[] = [
  {
    name: "Tatooine",
    regions: [
      { name: "Mos Eisley", sites: ["Spaceport"] },
      { name: "Dune Sea", sites: dunes },
      { name: "Jundland Deep", sites: ["Ravine"], item: "Sand-Filter" },
      ...["Jabba's Underworld", "Krayt Graveyard"].map((name) => ({
        name,
        sites: ["Entrance"],
        level: 99,
      })),
    ],
  },
  ...["Nar Shaddaa", "Corellia", "Bespin", "Mandalore"].map((name, i) => ({
    name,
    regions: [
      {
        name: "Landing Zone",
        sites: [
          "Spaceport",
          ...[
            ["Neon Bazaar", "Spice Exchange", "Cartel Heights"],
            ["Freight Yards", "Reactor Works", "Orbital Drydock"],
            ["Gas Mines", "Cloud Promenade", "Storm Platforms"],
            ["Ash Wastes", "Citadel Ruins", "Iron Foundry"],
          ][i],
        ],
      },
    ],
  })),
  {
    name: "Coruscant Level 1313",
    regions: [
      {
        name: "Lower City",
        sites: ["Freight Descent", "Neon Warrens", "Syndicate Vault"],
      },
    ],
  },
  {
    name: "The Maw",
    regions: [
      {
        name: "Gravity Rift",
        sites: ["Debris Belt", "Hollow Station", "Singularity Keep"],
      },
    ],
  },
];
export type Place = { planet: number; region: number; site: number };
export function address({ planet, region, site }: Place) {
  const p = planets[planet],
    r = p.regions[region];
  return [p.name, r.name, r.sites[site]].join(" : ");
}
export const ships = ["", "Z-95", "YT-1300", "Firespray", "Mandalorian Fang"];
type Traveler = {
  level: number;
  inventory: string[];
  lp: number;
  lpSpent?: number;
};
// Sectors open on Nav-Data charted in total, so spending LP never closes one.
export const charted = (h: Pick<Traveler, "lp" | "lpSpent">) =>
  h.lp + (h.lpSpent ?? 0);
export function requirement(
  h: Traveler,
  planet: number,
  region?: number,
  site?: number,
) {
  if (planet >= 5) return h.level < 99 ? "Requires Lv 99" : undefined;
  if (
    planet &&
    (h.level < 5 ||
      (!h.inventory.includes("Starship") &&
        !h.inventory.includes(ships[planet])))
  )
    return "Requires " + ships[planet] + " (Lv 5)";
  if (region === undefined) return;
  const r = planets[planet].regions[region];
  if (r.item && !h.inventory.includes(r.item))
    return "Requires item: " + r.item;
  if (r.level && h.level < r.level) return "Requires Lv " + r.level;
  if (site !== undefined && r.sites === dunes && costs[site] > charted(h))
    return "Requires " + costs[site].toLocaleString("en-US") + " LP";
  return undefined;
}
// Reset chips add signals to a sector whose own six are already logged.
type Scanner = {
  scans: Record<string, number>;
  signals?: Record<string, number>;
};
export function remaining(h: Scanner, place: Place) {
  const key = address(place);
  return 6 - (h.scans[key] ?? 0) + (h.signals?.[key] ?? 0);
}

export function scenery(place?: Place) {
  if (!place) return "city";
  const { planet, region, site } = place;
  if (planet)
    return ["", "city", "docks", "refinery", "ruins", "city", "refinery"][
      planet
    ];
  if (!region) return "settlement";
  if (region === 3) return "city";
  const name = planets[planet].regions[region].sites[site];
  if (name === "The Docks") return "docks";
  if (["Sky Bridge", "Spice Refinery"].includes(name)) return "refinery";
  if (["Moisture Farms", "Anchorhead Outskirts"].includes(name))
    return "settlement";
  return "ruins";
}
export const level99 = ({ planet, region }: Place) =>
  planet >= 5 || planets[planet].regions[region].level === 99;
// The weakest patrol a sector can field. Death Mark raises the floor sooner.
export function minTier(marked: boolean, place: Place) {
  const { planet, region, site } = place;
  if (level99(place)) return marked ? 4 : 3;
  if (!marked) return [1, 1, 2, 2, 3][planet];
  if (planet) return [0, 3, 3, 4, 4][planet];
  return planets[planet].regions[region].sites === dunes && costs[site] ? 2 : 1;
}
// Every win counts once toward the five wins, elites included. Tier IV and
// Tier V kills fill separate quotas.
export const quota = { wins: 5, iv: 2, v: 1 };
type Clears = {
  clears: Record<string, number>;
  elites: Record<string, number[]>;
  grandfathered: string[];
};
export function sectorStatus(h: Clears, key: string) {
  const wins = h.clears[key] ?? 0,
    [iv, v] = h.elites[key] ?? [0, 0];
  // Sectors cleared under the old five-win rule stay cleared.
  const legacy = h.grandfathered.includes(key);
  return {
    wins,
    iv,
    v,
    cleared: legacy || (wins >= quota.wins && iv >= quota.iv && v >= quota.v),
  };
}
export function clearText(h: Clears, place: Place) {
  const s = sectorStatus(h, address(place));
  return s.cleared
    ? "Sector cleared ✓"
    : `${s.wins}/${quota.wins} wins · Tier IV ${s.iv}/${quota.iv} · Tier V ${s.v}/${quota.v}`;
}
