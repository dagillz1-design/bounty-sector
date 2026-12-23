// Run with Node 24 next to the production src directory. Args: first seed, last seed.
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
registerHooks({
  resolve(s, c, next) {
    return next(
      s.startsWith(".") &&
        !s.split("/").at(-1).includes(".") &&
        c.parentURL?.endsWith(".ts")
        ? s + ".ts"
        : s,
      c,
    );
  },
});
const { initial, roles } = await import("./src/hero.ts");
const { combat, threat, names, pools, maxHP, xpGoal } =
  await import("./src/combat.ts");
const { rank, pledge, claim, redeemStock, milestones } =
  await import("./src/syndicates.ts");
const { remaining, requirement, planets, address, ships } =
  await import("./src/world.ts");
const { checkIn, progress, strike, redeem } = await import("./src/endgame.ts");
const { explore, story, manage, buy, decode, daily } =
  await import("./src/economy.ts");
const { parseBackup } = await import("./src/backup.ts");
const { power, stats } = await import("./src/loot.ts");
const sites = planets.flatMap((p, planet) =>
  p.regions.flatMap((r, region) =>
    r.sites.map((_, site) => ({ planet, region, site })),
  ),
);
const free = (h, p) => !requirement(h, p.planet, p.region, p.site);
const variant = process.env.CONTROL;
const start = Date.UTC(2026, 0, 1, 12);
let now;
Date.now = () => now;
function simulate(seed) {
  let x = seed * 7919 + 173;
  Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
  now = start;
  let heroes = [],
    active = 0,
    elapsed = 0,
    nextBreak = 3600000,
    checks = 0;
  function tick(ms) {
    now += ms;
    elapsed += ms;
  }
  function checkpoint() {
    const str = JSON.stringify({ version: 7, state: { heroes, active } });
    const state = parseBackup(str);
    assert.deepEqual(state, JSON.parse(str).state);
    checks++;
    return Buffer.byteLength(str);
  }
  function play(marked) {
    const role = roles[(seed - 1) % 3];
    let h = {
      ...initial(role),
      role,
      species: "Human",
      marked,
      id: ++active,
      level: 1,
      xp: 0,
      badges: heroes[0]?.badges ?? [],
    };
    heroes.push(h);
    const begin = elapsed;
    const m = {
      role,
      marked,
      shots: 0,
      cover: 0,
      flee: 0,
      refresh: 0,
      travel: 0,
      boss: 0,
      super: 0,
      heavy: 0,
      drops: 0,
      lv: {},
      tiers: [0, 0, 0, 0, 0, 0],
      pucks: 0,
      storm: 0,
    };
    let firstRed = 0,
      fullRed = 0,
      redDrops = 0,
      maxRepAt = 0;
    function advance(a) {
      tick(Math.max(0, h.ready - now));
      const n = combat(h, a, now);
      assert.notEqual(n, h);
      h = n;
      tick(300);
    }
    function move(p) {
      if (address(h.place) === address(p)) return;
      assert(!h.enemy && free(h, p));
      h.place = p;
      h.heat = 0;
      m.travel++;
      tick(2300);
      if (!h.visited.includes(address(p))) h.visited.push(address(p));
    }
    function inventory() {
      const score = (g) =>
        g.tier * 1000 +
        g.rating +
        g.perks.reduce(
          (v, [k, n]) =>
            v +
            n *
              {
                XP: 2,
                Attack: 1.5,
                Defense: 1,
                HP: 1,
                Evade: 0.6,
                Crit: 0.6,
                Credits: 0,
              }[k],
          0,
        );
      for (const g of [...h.gear]) {
        if (g.equipped) continue;
        const old = h.gear.find((i) => i.equipped && i.slot === g.slot);
        if (!old || score(g) > score(old)) {
          assert(manage(g.id, "equip")(h));
          if (old) assert(manage(old.id, "sell")(h));
        } else assert(manage(g.id, "sell")(h));
        tick(900);
      }
      h.hp = Math.min(h.hp, maxHP(h));
    }
    function medals() {
      heroes[active - 1] = h;
      for (let i = 0; i < 4; i++)
        if (!h.badges.includes(i)) {
          const r = claim(heroes, active, i, now);
          if (r) {
            heroes = r;
            h = heroes[active - 1];
            tick(1000);
          }
        }
    }
    function admin() {
      if (elapsed >= nextBreak) {
        now += 23 * 3600000;
        nextBreak += 3600000;
      }
      if (h.level >= 5 && role === "Enforcer") h.spec = "Heavy Gunner";
      if (h.level >= 20) {
        if (checkIn(h, now)) tick(900);
        if (daily(h)) tick(900);
        for (let i = 0; i < 10; i++)
          if (redeem(h, i, now)) {
            m.pucks++;
            tick(900);
          }
      }
      if (
        !marked &&
        m.boss < 10 &&
        h.raid.hour !== Math.floor(now / 3600000) &&
        h.hp > maxHP(h) * 0.6
      ) {
        tick(1000);
        if (strike(h, now, "primary")) m.boss++;
        tick(1000);
      }
      for (const name of ships.slice(1))
        if (!h.inventory.includes(name) && buy(name)(h)) tick(1000);
      if (h.faction < 0 || (h.rep[h.faction] === 900 && now >= h.pledgeUntil)) {
        const to = [1, 0, 2].find((i) => h.rep[i] < 900) ?? 2;
        if (pledge(h, to, now)) tick(1000);
      }
      for (let i = 0; i < 3; i++) if (redeemStock(h, i)) tick(1000);
      if (h.bikes.includes(2)) h.bike = 2;
      if (now >= h.boosts.XP && buy("XP stim")(h)) tick(1000);
      for (const p of sites)
        if (free(h, p) && remaining(h.scans, p)) {
          move(p);
          while (remaining(h.scans, p)) {
            const i = story(h);
            assert(explore(i, [1, 1, 1, 1, 0, 0][i])(h));
            tick(3500);
          }
        }
      inventory();
      while (h.contraband) {
        redDrops += Math.min(h.boxes[4], 36);
        const n = h.contraband;
        assert(decode()(h));
        m.drops += n - h.contraband;
        tick(1000);
        inventory();
      }
      if (!firstRed && h.gear.some((g) => g.tier === 4)) firstRed = h.level;
      if (!fullRed && h.gear.filter((g) => g.tier === 4).length === 6)
        fullRed = h.level;
      if (!maxRepAt && h.rep.every((r) => r === 900)) maxRepAt = h.level;
      medals();
    }
    function grind(p, goal) {
      move(p);
      const end = p.planet >= 5;
      let cap = end ? 3 : marked || h.wins % 5 === 4 ? 1 : 2;
      if (h.level < 5) cap = 1;
      if (variant?.includes("random")) cap = 5;
      let chosen = null;
      for (let i = 0; !chosen; i++) {
        if (i % 10 === 0) {
          tick(900);
          if (i) m.refresh++;
        }
        if (i > 5000) throw Error("no targets");
        const e = combat(h, "patrol", now).enemy;
        if (e && e.tier <= cap && (!goal || goal(e))) chosen = e;
      }
      advance({ target: chosen });
      if (
        !variant?.includes("noheal") &&
        h.hp < maxHP(h) * (marked ? 0.75 : 0.5)
      ) {
        advance("flee");
        m.flee++;
        return;
      }
      m.tiers[chosen.tier]++;
      const before = h.wins;
      for (let i = 0; h.enemy; i++) {
        if (i > 150) throw Error("fight stuck");
        const e = h.enemy;
        if (h.hp < maxHP(h) * 0.58 && !e.coverWait && (e.covers ?? 0) < 2) {
          advance("cover");
          m.cover++;
          continue;
        }
        if (h.level >= 5 && h.superAt <= now && (e.boss || end || e.tier > 1)) {
          advance("super");
          m.super++;
          continue;
        }
        const a =
          h.ordnance && (end || e.boss || (e.tier === 2 && h.ordnance > 25))
            ? 2
            : h.cells && (e.shield || h.cells > 10)
              ? 1
              : 0;
        m.shots++;
        if (a === 2) m.heavy++;
        advance(a);
      }
      if (end && before === h.wins) m.storm++;
    }
    function report() {
      const reds = h.gear.filter((g) => g.equipped && g.tier === 4).length;
      return {
        level: h.level,
        wins: h.wins,
        deaths: h.deaths,
        secs: (elapsed - begin) / 1000,
        credits: h.credits,
        reds,
        lp: h.lp,
      };
    }
    let last = 0,
      cycles = 0,
      final = false;
    while (++cycles < 80000) {
      if (h.level !== last || cycles % 12 === 0 || final) {
        admin();
        if (h.level !== last) {
          last = h.level;
          if ([2, 5, 10, 20, 25, 50, 68, 90, 99, 100].includes(last)) {
            m.lv[last] = report();
            heroes[active - 1] = h;
            checkpoint();
            if (process.env.TRACE)
              console.error(
                seed,
                marked,
                last,
                h.wins,
                h.deaths,
                h.ordnance,
                m.flee,
              );
          }
        }
      }
      if (variant && h.level >= 25) break;
      if (marked && h.level >= 50) break;
      if (h.level >= 99 && !marked) {
        final = true;
        const missing = names.findIndex((n) => (h.dossiers[n] ?? 0) < 99);
        const uncleared = sites.find(
          (p) => p.planet >= 5 && (h.clears[address(p)] ?? 0) < 5,
        );
        if (
          missing < 0 &&
          !uncleared &&
          h.gear.filter((g) => g.tier === 4).length === 6 &&
          h.badges.length >= 3 &&
          h.rep.every((n) => n === 900)
        )
          break;
        if (missing >= 0 && missing < 9) {
          grind(
            sites
              .filter(
                (p) =>
                  p.planet < 5 &&
                  (p.planet || p.region) &&
                  pools[p.planet].includes(missing),
              )
              .sort((a, b) => threat(a) - threat(b))[0],
            (e) => e.name === names[missing],
          );
        } else if (h.ordnance < 5) {
          grind(sites[1]);
        } else {
          const p =
            uncleared ??
            sites.find(
              (p) =>
                p.planet >= 5 &&
                (missing < 0 || pools[p.planet].includes(missing)),
            );
          grind(
            p,
            uncleared || missing < 0 ? null : (e) => e.name === names[missing],
          );
        }
        continue;
      }
      const limit = Math.max(1, Math.floor(h.level * (marked ? 0.87 : 1)));
      const farm = sites.filter(
        (p) =>
          p.planet < 5 &&
          (p.planet || p.region) &&
          free(h, p) &&
          threat(p) <= limit,
      );
      grind(farm.reduce((a, b) => (threat(a) > threat(b) ? a : b)));
    }
    if (cycles >= 80000)
      throw Error(
        JSON.stringify([
          seed,
          marked,
          report(),
          h.badges,
          h.rep,
          m.boss,
          h.raid,
          h.dossiers,
          h.clears,
        ]),
      );
    medals();
    return {
      ...m,
      ...report(),
      firstRed,
      fullRed,
      redDrops,
      maxRepAt,
      cells: h.cells,
      ordnance: h.ordnance,
      beskar: h.beskar,
      power: power(h),
      def: stats(h).Defense,
    };
  }
  const main = play(false);
  if (variant) return { seed, variant, main };
  const hard = play(true);
  active = 1;
  const bytes = checkpoint();
  if (process.env.SAVES)
    writeFileSync(
      process.env.SAVES + "/seed" + seed + ".json",
      JSON.stringify({ version: 7, state: { heroes, active } }),
    );
  const result = progress(heroes[0]);
  assert.equal(result.percent, "100.00%");
  assert.equal(main.reds, 6);
  return {
    seed,
    main,
    hard,
    checks,
    bytes,
    progress: result.percent,
    days: Math.floor((now - start) / 86400000) + 1,
    categories: seed === 1 ? result.text : undefined,
  };
}
for (let i = +process.argv[2]; i <= +process.argv[3]; i++)
  console.log(JSON.stringify(simulate(i)));
