import type { Hero } from "./hero";
import { prestigeGoal, xpGoal } from "./progression.ts";
import { bossAt, hourMs, payout } from "./endgame.ts";
import { milestones, medals, qualified } from "./syndicates.ts";
import type { Crew } from "./crew.ts";

export type HoloMessage = {
  id: number;
  kind: "system" | "boss" | "streak" | "player";
  from: string;
  subject: string;
  body: string;
  sent: number;
  read: boolean;
  credits: number;
  beskar: number;
  claimed: boolean;
};
// Account-wide, next to the heroes in the same save.
export type Account = {
  callsign: string;
  enlistedDate: string;
  totalBattles: number;
  respectCount: number;
  streakDays: number;
  lastLoginDate: string;
  holoMail: HoloMessage[];
  mailSerial: number;
  // Last World Boss hour already summarised, by hero id.
  reported: Record<string, number>;
  crew: Crew | null;
};
export const callsignLimit = 20;
export const inboxSize = 50;
export const stipend = 150;

// The streak follows the player's own calendar, not UTC.
export function calendarDay(now: number, shift = 0) {
  const d = new Date(now);
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + shift, 12);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}
export const claimable = (m: HoloMessage) =>
  !m.claimed && (m.credits > 0 || m.beskar > 0);
export const unread = (a: Account) => a.holoMail.filter((m) => !m.read).length;
type Draft = Pick<HoloMessage, "kind" | "from" | "subject" | "body"> &
  Partial<Pick<HoloMessage, "credits" | "beskar">>;
export function deliver(a: Account, draft: Draft, now: number): Account {
  const id = a.mailSerial + 1;
  let holoMail = [
    {
      id,
      sent: now,
      read: false,
      claimed: false,
      credits: 0,
      beskar: 0,
      ...draft,
    },
    ...a.holoMail,
  ];
  // Make room with the oldest finished message. Unclaimed rewards always stay.
  while (holoMail.length > inboxSize) {
    const spare = holoMail
      .filter((m) => m.id !== id && !claimable(m))
      .reverse();
    const old = spare.find((m) => m.read) ?? spare[0];
    if (!old) break;
    holoMail = holoMail.filter((m) => m !== old);
  }
  return { ...a, holoMail, mailSerial: id };
}
// Older saves never counted encounters. Wins and defeats are the known minimum.
export function enlist(heroes: Hero[], now: number): Account {
  return deliver(
    {
      callsign: "Operative " + (1000 + Math.floor(Math.random() * 9000)),
      enlistedDate: calendarDay(now),
      totalBattles: heroes.reduce((sum, h) => sum + h.wins + h.deaths, 0),
      respectCount: 0,
      streakDays: 0,
      lastLoginDate: "",
      holoMail: [],
      mailSerial: 0,
      reported: {},
      crew: null,
    },
    {
      kind: "system",
      from: "Mos Eisley Guildmaster",
      subject: "Welcome to the Guild",
      body: "Word travels fast in Mos Eisley, and yours reached my table before you did. The Hutts are hiring, the Pykes are watching, and the Empire is pretending not to notice either.\n\nTake these Credits. Buy a blaster that fires straight, keep your Heat low, and check this channel every day. The Guild pays people who show up.",
      credits: stipend,
    },
    now,
  );
}
export const streakReward = (day: number) => ({
  credits: 100 * Math.min(day, 7),
  beskar: Number(day % 7 === 0),
});
function checkIn(a: Account, now: number): Account {
  const today = calendarDay(now);
  if (a.lastLoginDate === today) return a;
  // A clock that ran ahead pays nothing twice and keeps the streak.
  if (a.lastLoginDate > today)
    return a.lastLoginDate > calendarDay(now, 1)
      ? { ...a, lastLoginDate: today }
      : a;
  const day = a.lastLoginDate === calendarDay(now, -1) ? a.streakDays + 1 : 1;
  const reward = streakReward(day);
  return deliver(
    { ...a, streakDays: day, lastLoginDate: today },
    {
      kind: "streak",
      from: "Guild Paymaster",
      subject: "Day " + day + " check-in reward",
      body:
        "You checked in " +
        (day === 1 ? "today" : day + " days in a row") +
        ". Rewards grow until day 7, and every seventh day adds a Beskar Ingot. Miss a day and the count starts over.",
      ...reward,
    },
    now,
  );
}
function report(a: Account, h: Hero, now: number): Account {
  const { hour, damage, hits, xp, credits } = h.raid;
  if (!damage || hour >= Math.floor(now / hourMs)) return a;
  if ((a.reported[h.id] ?? -1) >= hour) return a;
  const boss = bossAt(hour),
    eligible = qualified(h.raid),
    pay = payout(damage, eligible);
  const boxes = pay.purple + pay.red;
  return deliver(
    { ...a, reported: { ...a.reported, [h.id]: hour } },
    {
      kind: "boss",
      from: "Guild Bounty Office",
      subject: boss.name + " payout summary",
      body:
        `${h.species} ${h.role} #${h.id} fought the ${boss.name} on ${boss.planet}.\n\n` +
        `Damage: ${damage.toLocaleString("en-US")} in ${hits.toLocaleString("en-US")} ${hits === 1 ? "attack" : "attacks"}\n` +
        `Earned: ${(xp ?? pay.xp).toLocaleString("en-US")} XP, ${(credits ?? pay.credits).toLocaleString("en-US")} Credits, ${pay.beskar} Beskar, ${boxes} sealed Contraband\n` +
        `Participation: ${eligible ? "qualified" : "not qualified"}\n\n` +
        "These rewards were paid during the fight.",
    },
    now,
  );
}
// Runs on load, every minute and at midnight. Returns the same object when
// there is nothing new, so an idle game never rewrites its save.
export function sync(a: Account, heroes: Hero[], now: number): Account {
  return heroes.reduce((acc, h) => report(acc, h, now), checkIn(a, now));
}
// A battle is a new patrol contact, or the first attack on an hourly boss.
export function afterAction(a: Account, old: Hero, next: Hero, now: number) {
  let result = a;
  const raid = next.raid.hour !== old.raid.hour;
  if (raid) result = report(result, old, now);
  if ((!old.enemy && next.enemy) || raid)
    result = { ...result, totalBattles: result.totalBattles + 1 };
  return result;
}
export function claimMessage(a: Account, h: Hero, id: number) {
  const m = a.holoMail.find((x) => x.id === id);
  if (!m || !claimable(m)) return null;
  return {
    account: {
      ...a,
      holoMail: a.holoMail.map((x) =>
        x === m ? { ...m, claimed: true, read: true } : x,
      ),
    },
    hero: {
      ...h,
      credits: h.credits + m.credits,
      beskar: h.beskar + m.beskar,
    },
    text: rewardText(m),
  };
}
export const rewardText = (m: Pick<HoloMessage, "credits" | "beskar">) =>
  [
    m.credits && "+" + m.credits.toLocaleString("en-US") + " Credits",
    m.beskar && "+" + m.beskar + " Beskar",
  ]
    .filter(Boolean)
    .join(" · ");

export function lifetimeXP(
  h: Pick<Hero, "level" | "xp" | "rimRank" | "rimXp">,
) {
  let sum = h.xp + h.rimXp;
  for (let l = 1; l < h.level; l++) sum += xpGoal(l);
  for (let r = 0; r < h.rimRank; r++) sum += prestigeGoal(r);
  return sum;
}
export function compact(n: number) {
  for (const [size, unit] of [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ] as const)
    if (n >= size)
      return (Math.floor((n * 100) / size) / 100).toFixed(2) + unit;
  return String(n);
}
export const openTriumphs = (heroes: Hero[], now: number) => {
  const values = milestones(heroes, now);
  return medals.filter(
    (m, i) => values[i] >= m.goal && !heroes[0]?.badges.includes(i),
  );
};
