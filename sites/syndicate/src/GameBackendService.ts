import { useAccount } from "./store";
import { power } from "./loot";
import { crewKills, crewRank, type Crew, type CrewDraft } from "./crew";
import type { Hero } from "./hero";

export const boards = ["Power", "Level", "Death Mark", "Prestige"] as const;
export type Board = (typeof boards)[number];
export type Standing = {
  key: string;
  name: string;
  detail: string;
  score: number;
  // Rivals are simulated until online play exists.
  kind: "you" | "simulated" | "player";
};
export type CrewState = {
  crew: Crew;
  rank: number;
  kills: number;
  members: { id: string; name: string; detail: string }[];
};
// Screens talk to this interface only. An online backend can replace the local
// one without changing them, which is why every call returns a promise.
export interface GameBackendService {
  readonly online: boolean;
  crew(): Promise<CrewState | null>;
  saveCrew(draft: CrewDraft): Promise<CrewState>;
  leaveCrew(): Promise<void>;
  leaderboard(board: Board): Promise<Standing[]>;
}
type Rival = [
  name: string,
  power: number,
  level: number,
  prestige: number,
  marked: boolean,
];
const rivals: Rival[] = [
  ["Vex Tarrin", 1385, 99, 14, true],
  ["Sister Kaldo", 1210, 99, 6, false],
  ["Orrin Dusk", 1040, 99, 2, true],
  ["Nib Sarrow", 820, 88, 0, false],
  ["Jax Verro", 610, 71, 0, true],
  ["Threnn Oko", 430, 52, 0, false],
  ["Mags Holloway", 265, 34, 0, true],
  ["Pell Dunewalker", 120, 15, 0, false],
];
const scoreOf = (
  board: Board,
  power: number,
  level: number,
  prestige: number,
) => (board === "Power" ? power : board === "Prestige" ? prestige : level);
function describe(h: Hero) {
  return `Lv ${h.level} ${h.species} ${h.role}`;
}
function localCrew(): CrewState | null {
  const { heroes, profile } = useAccount.getState();
  return profile.crew
    ? {
        crew: profile.crew,
        rank: crewRank(heroes, profile.crew),
        kills: crewKills(heroes),
        members: heroes.map((h) => ({
          id: String(h.id),
          name: `${h.species} ${h.role} #${h.id}`,
          detail: `Lv ${h.level} · ${h.wins.toLocaleString("en-US")} kills`,
        })),
      }
    : null;
}
export const localBackend: GameBackendService = {
  online: false,
  async crew() {
    return localCrew();
  },
  async saveCrew(draft) {
    if (!useAccount.getState().setCrew(draft))
      throw Error(
        useAccount.getState().warning ||
          "Use a name of 2 or more characters and a tag of 2 to 4 letters or numbers.",
      );
    return localCrew()!;
  },
  async leaveCrew() {
    if (!useAccount.getState().setCrew(null))
      throw Error(useAccount.getState().warning);
  },
  async leaderboard(board) {
    const { heroes, profile } = useAccount.getState();
    const deathMark = board === "Death Mark";
    return [
      ...heroes
        .filter((h) => !deathMark || h.marked)
        .map((h) => ({
          key: "hero-" + h.id,
          name: profile.callsign + " #" + h.id,
          detail: describe(h),
          score: scoreOf(board, power(h), h.level, h.rimRank),
          kind: "you" as const,
        })),
      ...rivals
        .filter(([, , , , marked]) => !deathMark || marked)
        .map(([name, power, level, prestige]) => ({
          key: name,
          name,
          detail: "Lv " + level + " · Simulated rival",
          score: scoreOf(board, power, level, prestige),
          kind: "simulated" as const,
        })),
    ].sort((a, b) => b.score - a.score);
  },
};
export const backend: GameBackendService = localBackend;
