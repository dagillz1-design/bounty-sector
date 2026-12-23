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
type Traveler = { level: number; inventory: string[]; lp: number };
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
  if (site !== undefined && r.sites === dunes && costs[site] > h.lp)
    return "Requires " + costs[site].toLocaleString("en-US") + " LP";
  return undefined;
}
export function remaining(scans: Record<string, number>, place: Place) {
  return 6 - (scans[address(place)] ?? 0);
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
export function clearText(h: { clears: Record<string, number> }, place: Place) {
  const n = h.clears[address(place)] ?? 0;
  return n === 5 ? "Sector cleared ✓" : n + " / 5 wins to clear";
}
