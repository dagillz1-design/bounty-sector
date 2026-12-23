import { loadout } from "./combat";
export const roles = ["Bounty Hunter", "Enforcer", "Smuggler"] as const;
export const species = [
  "Human",
  "Twi'lek",
  "Rodian",
  "Trandoshan",
  "Zabrak",
  "Chiss",
] as const;
export type Draft = {
  role: (typeof roles)[number];
  species: (typeof species)[number];
  marked: boolean;
};
export function initial(role: Draft["role"]) {
  return {
    ...loadout(role),
    hp: role === "Enforcer" ? 105 : 100,
    lp: 0,
    credits: 0,
    beskar: 0,
    marks: 0,
    inventory: [] as string[],
    unread: 0,
    place: { planet: 0, region: 0, site: 0 },
    scans: {} as Record<string, number>,
    visited: ["Tatooine : Mos Eisley : Spaceport"],
  };
}
export type Hero = ReturnType<typeof initial> &
  Draft & { id: number; level: number; xp: number };
