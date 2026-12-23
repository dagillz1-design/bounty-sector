import type { Hero } from "./hero";

export type Crew = {
  name: string;
  tag: string;
  motto: string;
  founded: string;
};
export type CrewDraft = Pick<Crew, "name" | "tag" | "motto">;
// Ranks open on kills across the whole roster.
export const crewPerks = [
  { kills: 0, text: "+1% Credits" },
  { kills: 2500, text: "+1% XP" },
  { kills: 15000, text: "+1% Contraband drop rate" },
];
export const crewKills = (heroes: Pick<Hero, "wins">[]) =>
  heroes.reduce((sum, h) => sum + h.wins, 0);
export const crewRank = (heroes: Pick<Hero, "wins">[], crew: Crew | null) =>
  crew ? crewPerks.filter(({ kills }) => crewKills(heroes) >= kills).length : 0;
// Heroes carry the rank, so combat rules never need the account.
export function enlistCrew(heroes: Hero[], crew: Crew | null) {
  const rank = crewRank(heroes, crew);
  return heroes.every((h) => h.crewRank === rank)
    ? heroes
    : heroes.map((h) => (h.crewRank === rank ? h : { ...h, crewRank: rank }));
}
export function cleanDraft({ name, tag, motto }: CrewDraft): CrewDraft | null {
  const next = {
    name: name.trim().replace(/\s+/g, " ").slice(0, 24),
    tag: tag
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 4),
    motto: motto.trim().replace(/\s+/g, " ").slice(0, 80),
  };
  return next.name.length >= 2 && next.tag.length >= 2 ? next : null;
}
