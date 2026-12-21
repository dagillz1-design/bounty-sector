import { grant } from "./loot";
import type { Transaction } from "./economy";
import { maxHP } from "./combat";
import {
  combat,
  loadout,
  specs,
  record,
  type Spec,
  type Action,
} from "./combat";
import { create } from "zustand";
import { persist } from "zustand/middleware";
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
import { address, remaining, requirement, type Place } from "./world";
function initial(role: Draft["role"]) {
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
interface Account {
  fight: (action: Action) => void;
  specialize: (spec: Spec) => void;
  heroes: Hero[];
  travel: (place: Place) => void;
  transact: (fn: Transaction) => void;
  read: () => void;
  active: number | null;
  recruit: (draft: Draft) => void;
  select: (id: number) => void;
}
export const useAccount = create<Account>()(
  persist(
    (set) => {
      const change = (fn: (hero: Hero) => Hero) =>
        set(({ active, heroes }) => ({
          heroes: heroes.map((h) => (h.id === active ? fn(h) : h)),
        }));
      return {
        fight: (a) => change((h) => combat(h, a)),
        specialize: (spec) =>
          change((h) =>
            h.level >= 5 && specs[h.role].some((s) => s === spec)
              ? record({ ...h, spec }, "Subclass • " + spec)
              : h,
          ),
        travel: (place) =>
          change((h) =>
            requirement(h, place.planet, place.region, place.site)
              ? h
              : address(h.place) === address(place)
                ? h
                : record(
                    {
                      ...h,
                      enemy: null,
                      heat: 0,
                      burst: 0,
                      place,
                      visited: [...new Set([...h.visited, address(place)])],
                    },
                    "Arrived • " + address(place),
                  ),
          ),
        transact: (fn) =>
          change((h) => {
            const next = structuredClone(h);
            const message = fn(next);
            if (!message) return h;
            next.hp = Math.min(next.hp, maxHP(next));
            return record(next, message);
          }),
        read: () => change((h) => ({ ...h, unread: 0 })),
        heroes: [],
        active: null,
        recruit: (draft) =>
          set(({ heroes }) => {
            const id = heroes.length + 1;
            return {
              active: id,
              heroes: [
                ...heroes,
                { ...initial(draft.role), ...draft, id, level: 1, xp: 0 },
              ],
            };
          }),
        select: (id) => set({ active: id }),
      };
    },
    {
      name: "syndicate-account",
      version: 5,
      migrate: (state, version) => {
        const saved = state as Pick<Account, "heroes" | "active">;
        return {
          ...saved,
          heroes: saved.heroes.map((h) => {
            if (version === 4) return { ...initial(h.role), ...h };
            const migrated = {
              ...initial(h.role),
              ...h,
              boxes: [h.contraband ?? 0, 0, 0, 0, 0],
              unread: h.contraband ?? 0,
              inventory: (h.inventory ?? []).filter(
                (x) => x !== "Training blaster",
              ),
            };
            if (h.inventory?.includes("Training blaster"))
              grant(migrated, 0, 0, "Training Blaster", []);
            return migrated;
          }),
        };
      },
    },
  ),
);
