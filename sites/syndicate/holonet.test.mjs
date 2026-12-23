import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(s, c, next) {
    return next(
      s.startsWith(".") && !/\.\w+$/.test(s) && c.parentURL?.endsWith(".ts")
        ? s + ".ts"
        : s,
      c,
    );
  },
});
const { initial } = await import("./src/hero.ts");
const { parseBackup } = await import("./src/backup.ts");
const { strike, bossAt, hourMs } = await import("./src/endgame.ts");
const { combat, encounter } = await import("./src/combat.ts");
const { boost } = await import("./src/loot.ts");
const { baseGoal, xpGoal, prestigeGoal } = await import("./src/progression.ts");
const { cleanDraft, crewRank, enlistCrew } = await import("./src/crew.ts");
const P = await import("./src/profile.ts");
const at = (d, h = 12) => new Date(2026, 11, d, h).getTime();
const hero = (extra = {}) => ({
  ...initial("Enforcer"),
  role: "Enforcer",
  species: "Human",
  marked: false,
  id: 1,
  level: 30,
  xp: 0,
  ...extra,
});
const parse = (heroes, profile) =>
  parseBackup(
    JSON.stringify({ version: 7, state: { heroes, active: 1, profile } }),
  );

// 1. A save from before profiles keeps every field and enlists once.
{
  const old = hero({ wins: 40, deaths: 3, credits: 777 });
  delete old.crewRank;
  const loaded = parse([old]);
  assert.equal(loaded.profile, undefined);
  assert.deepEqual(loaded.heroes[0], { ...old, crewRank: 0 });
  const a = P.enlist(loaded.heroes, at(23));
  assert.equal(a.enlistedDate, "2026-12-23");
  assert.equal(a.totalBattles, 43);
  assert.equal(a.respectCount, 0);
  assert.equal(P.unread(a), 1);
  assert.equal(a.holoMail[0].from, "Mos Eisley Guildmaster");
  assert.equal(a.holoMail[0].credits, P.stipend);
  assert.deepEqual(parse([old], a).profile, a);
  // Damaged profiles never lock the heroes.
  for (const bad of [{ ...a, streakDays: -1 }, "x", { ...a, holoMail: [{}] }]) {
    const saved = parse([old], bad);
    assert.equal(saved.profile, undefined);
    assert.equal(saved.heroes[0].credits, 777);
  }
}

// 2. The streak pays once per calendar day.
{
  let a = P.sync(P.enlist([], at(1)), [], at(1));
  assert.equal(a.streakDays, 1);
  assert.equal(P.sync(a, [], at(1, 23)), a, "same day changes nothing");
  for (let d = 2; d <= 7; d++) a = P.sync(a, [], at(d, 0));
  assert.equal(a.streakDays, 7);
  assert.equal(a.holoMail[0].credits, 700);
  assert.equal(a.holoMail[0].beskar, 1);
  assert.equal(a.holoMail.filter((m) => m.kind === "streak").length, 7);
  assert.equal(P.sync(a, [], at(9)).streakDays, 1, "a missed day resets");
  // Month ends, and clocks that jump forward or back.
  a = { ...a, lastLoginDate: "2026-12-31", streakDays: 9 };
  const january = new Date(2027, 0, 1, 1).getTime();
  assert.equal(P.sync(a, [], january).streakDays, 10);
  const back = P.sync({ ...a, lastLoginDate: "2030-01-01" }, [], at(9));
  assert.equal(back.lastLoginDate, "2026-12-09");
  assert.equal(back.holoMail.length, a.holoMail.length);
  assert.equal(back.streakDays, 9);
}

// 3. Attachments pay once, and unclaimed ones survive a full inbox.
{
  let a = P.enlist([], at(1));
  const h = hero({ credits: 5 });
  const id = a.holoMail[0].id;
  const paid = P.claimMessage(a, h, id);
  assert.equal(paid.hero.credits, 5 + P.stipend);
  assert.equal(paid.account.holoMail[0].read, true);
  assert.equal(P.claimMessage(paid.account, paid.hero, id), null);
  assert.equal(P.claimMessage(a, h, 999), null);
  for (let i = 0; i < 80; i++)
    a = P.deliver(
      a,
      { kind: "system", from: "x", subject: "s" + i, body: "" },
      at(2),
    );
  assert.equal(a.holoMail.length, P.inboxSize);
  assert(a.holoMail.some((m) => m.id === id && P.claimable(m)));
  assert.equal(a.holoMail[0].subject, "s79");
}

// 4. Battles and World Boss summaries.
{
  const hour = Math.floor(at(10) / hourMs) * hourMs;
  let h = hero({ place: { planet: 0, region: 1, site: 0 } });
  let a = P.sync(P.enlist([h], hour), [h], hour);
  const step = (next, now) => {
    a = P.afterAction(a, h, next, now);
    h = next;
  };
  const target = encounter(1, 1, "Rogue IG-Droid", 0, false);
  step(combat(h, { target }, hour), hour);
  assert.equal(a.totalBattles, 1);
  step(
    combat(h, 0, hour + 1000, () => 0.5),
    hour + 1000,
  );
  assert.equal(a.totalBattles, 1, "attacks are not battles");
  h = { ...h, enemy: null, ready: 0 };
  const hit = (now) => {
    const next = structuredClone({ ...h, hp: 100 });
    assert(strike(next, now));
    step(next, now);
  };
  hit(hour + 60000);
  hit(hour + 62000);
  assert.equal(a.totalBattles, 2);
  assert(!a.holoMail.some((m) => m.kind === "boss"), "event still running");
  const later = hour + hourMs + 5000;
  const reported = P.sync(a, [h], later);
  assert.equal(reported.holoMail[0].kind, "boss");
  assert.match(
    reported.holoMail[0].subject,
    new RegExp(bossAt(hour / hourMs).name),
  );
  assert.match(reported.holoMail[0].body, /in 2 attacks/);
  assert.equal(P.sync(reported, [h], later), reported, "one summary");
  // Attacking the next boss first still files the old summary.
  hit(later);
  assert.equal(a.holoMail.filter((m) => m.kind === "boss").length, 1);
  assert.equal(a.totalBattles, 3);
  assert.deepEqual(parse([h], a).profile, a);
}

// 5. Crew ranks and their perks.
{
  const crew = {
    ...cleanDraft({ name: "  Dune   Crew ", tag: "d-c1x9", motto: " hi " }),
    founded: "2026-12-23",
  };
  assert.deepEqual(
    [crew.name, crew.tag, crew.motto],
    ["Dune Crew", "DC1X", "hi"],
  );
  assert.equal(cleanDraft({ name: "x", tag: "AB", motto: "" }), null);
  assert.equal(cleanDraft({ name: "Crew", tag: "!!", motto: "" }), null);
  const roster = [hero({ wins: 2000 }), hero({ id: 2, wins: 500 })];
  assert.equal(crewRank(roster, null), 0);
  const joined = enlistCrew(roster, crew);
  assert.deepEqual(
    joined.map((h) => h.crewRank),
    [2, 2],
  );
  assert.equal(enlistCrew(joined, crew), joined);
  assert.equal(boost(joined[0], "Credits") - boost(roster[0], "Credits"), 1);
  assert.equal(boost(joined[0], "XP") - boost(roster[0], "XP"), 1);
  assert.equal(enlistCrew(joined, null)[0].crewRank, 0);
}

// 6. Career numbers.
assert.deepEqual([0, 999, 1000, 5127, 1429999, 2.5e9].map(P.compact), [
  "0",
  "999",
  "1.00K",
  "5.12K",
  "1.42M",
  "2.50B",
]);
assert.equal(
  P.lifetimeXP(hero({ level: 3, xp: 7 })),
  baseGoal(1) + baseGoal(2) + 7,
);
assert.equal(
  P.lifetimeXP(hero({ level: 2, rimRank: 1, rimXp: 4 })),
  xpGoal(1) + prestigeGoal(0) + 4,
);
console.log("Holo-Net checks passed.");
