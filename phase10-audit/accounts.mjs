// Full account runs on the production rules. Usage: node accounts.mjs first last
// PLAYER=full (default) also uses mail, a crew, the Quartermaster, crafted
// consumables and Rank 10 exclusives. PLAYER=10c repeats the Phase 10C bot.
// CRAFT=off drops consumables only. CHASE=n hunts exclusives for up to n hours
// after 100%, and skips the Death Mark hero.
// STRATEGY=optimized (default) | random   DM_HOURS caps the Death Mark hero.
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import engine, { seeded } from "./engine.mjs";
const { initial, roles } = engine.hero;
const { combat, scout, relocate, threat, names, pools, maxHP, shieldCap } =
  engine.combat;
const { pledge, claim, redeemStock, stock, rank, maxRep, repLimit } =
  engine.syndicates;
const {
  remaining,
  requirement,
  planets,
  address,
  ships,
  minTier,
  sectorStatus,
  quota,
} = engine.world;
const { checkIn, progress, strike, redeem, event } = engine.endgame;
const {
  explore,
  story,
  manage,
  buy,
  decode,
  daily,
  claimMail,
  resetScan,
  offers,
  available,
} = engine.economy;
const { parseBackup } = engine.backup;
const { power, gains, signature, sets } = engine.loot;
const { gates } = engine.progression;
const { scrap, infuse, donorFor, infusionCost, upgrade, upgradeCost } =
  engine.workbench;
const { install, modulePrices } = engine.shipyard;
const { affordable } = engine.wallet;
const { cosmetics } = engine.cosmetics;
const { enlist, sync, afterAction, claimable, claimMessage } = engine.profile;
const { crewRank } = engine.crew;
const { lootCatalog, endgameItems } = engine["data/lootCatalog"];
const known = new Set(lootCatalog.map((i) => i.name));
const exclusiveNames = new Set([
  ...sets.flatMap((s) => s.pieces.map((p) => p.name)),
  ...endgameItems.map((i) => i.name),
]);
const full = (process.env.PLAYER ?? "full") === "full";
const craft = full && process.env.CRAFT !== "off";
const chase = +(process.env.CHASE ?? 0);
const strategy = process.env.STRATEGY ?? "optimized";
const dmHours = +(process.env.DM_HOURS ?? 60);
const hub = { planet: 0, region: 0, site: 0 };
const sites = planets.flatMap((p, planet) =>
  p.regions.flatMap((r, region) =>
    r.sites.map((_, site) => ({ planet, region, site })),
  ),
);
const field = sites.filter((p) => p.planet || p.region);
const start = Date.UTC(2026, 0, 1, 12);
const free = (h, p) => !requirement(h, p.planet, p.region, p.site);
let now;
Date.now = () => now;

// One decision. All fights in this file use it, trials included.
function choose(h, saveSuper) {
  const e = h.enemy,
    hard = e.tier >= 3 || e.boss;
  if (
    h.hp < maxHP(h) * (h.marked ? 0.7 : 0.55) &&
    !e.coverWait &&
    (e.covers ?? 0) < (h.marked ? 9 : 2)
  )
    return "cover";
  if (
    !saveSuper &&
    h.level >= 5 &&
    h.superAt <= now &&
    (hard || (h.marked && e.tier > 1))
  )
    return "super";
  if (e.shield && h.cells) return 1;
  if (h.ordnance && (hard || (e.tier === 2 && h.ordnance > 15))) return 2;
  return h.cells > 10 ? 1 : 0;
}
// Ask the real engine how a sector would go: XP per second and loss rate.
function forecast(hero, place, rng) {
  const saved = now;
  let xp = 0,
    time = 0,
    losses = 0;
  const fights = 24;
  for (let i = 0; i < fights; i++) {
    let h = {
      ...hero,
      place,
      heat: 40,
      hp: maxHP(hero),
      shield: shieldCap(hero.level),
      xp: 0,
      level: hero.level,
      ready: 0,
      wins: i % 5,
      bossPaid: 0,
      enemy: null,
      restUntil: 0,
      // Sustainable supply: spend at most what a few wins return.
      ordnance: Math.min(1, hero.ordnance),
      cells: Math.min(4, hero.cells),
      superAt: Infinity,
      log: [],
    };
    let pick = null;
    for (let k = 0; k < 10; k++) {
      const e = scout(h, now, rng);
      if (e && (!pick || e.tier < pick.tier)) pick = e;
    }
    h = { ...h, enemy: pick };
    time += 0.9;
    for (let n = 0; h.enemy && n < 150; n++) {
      now = Math.max(now, h.ready);
      h = combat(h, choose(h, true), now, rng);
      now += 300;
    }
    if (h.deaths > hero.deaths) losses++;
    // Level-ups inside a trial would hide XP. Count them as a full bar.
    xp += h.level > hero.level ? engine.combat.xpGoal(hero.level) : h.xp;
    time += (4.6 * (maxHP(hero) - Math.max(0, h.hp))) / maxHP(hero);
  }
  time += (now - saved) / 1000;
  now = saved;
  return { rate: xp / time, loss: losses / fights };
}
function simulate(seed) {
  const rng = seeded(seed);
  Math.random = rng;
  now = start;
  let heroes = [],
    active = 0,
    elapsed = 0,
    nextBreak = 3600000,
    checks = 0,
    account = full
      ? {
          ...enlist([], now),
          crew: { name: "Test Crew", tag: "TEST", motto: "", founded: "" },
        }
      : undefined;
  function tick(ms) {
    now += ms;
    elapsed += ms;
  }
  function checkpoint() {
    const text = JSON.stringify({
      version: 7,
      state: { heroes, active, profile: account },
    });
    assert.deepEqual(parseBackup(text), JSON.parse(text).state);
    checks++;
    return text.length;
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
      shots: 0,
      cover: 0,
      flee: 0,
      hub: 0,
      rest: 0,
      heavy: 0,
      super: 0,
      ambush: 0,
      raidQualified: 0,
      raidDeaths: 0,
      tierWins: [0, 0, 0, 0, 0, 0],
      tierLosses: [0, 0, 0, 0, 0, 0],
      bacta: 0,
      defeatWait: 0,
      bought: {},
      drops: 0,
      gearSteps: {},
      gap: { hours: 0, from: 0, to: 0 },
      levels: {},
    };
    let last = 0,
      farmAt = null,
      deathsHere = 0,
      firstRed = 0,
      maxRepAt = 0,
      fullRed = 0;
    const firstTier = [];
    const seen = new Set(),
      exclusives = new Set();
    let stims = 0,
      gearAt = 0,
      gearLevel = 1;
    // A stronger item or infusion. Upgrades with Credits do not count.
    function improved() {
      m.gearSteps[h.level] = (m.gearSteps[h.level] ?? 0) + 1;
      const hours = (elapsed - begin) / 3600000;
      if (hours - gearAt > m.gap.hours && h.level < 99)
        m.gap = { hours: hours - gearAt, from: gearLevel, to: h.level };
      gearAt = hours;
      gearLevel = h.level;
    }
    const spent = {};
    const earned = { credits: 0, lp: 0, beskar: 0 };
    const mailed = { credits: 0, beskar: 0 };
    let wallet = { credits: 0, lp: 0, beskar: 0 };
    // Books every balance change: rises as income, falls against a purpose.
    function book(purpose) {
      for (const k of Object.keys(wallet)) {
        const change = h[k] - wallet[k];
        if (change > 0) earned[k] += change;
        else if (change < 0)
          (spent[purpose] ??= { credits: 0, lp: 0, beskar: 0 })[k] -= change;
      }
      wallet = { credits: h.credits, lp: h.lp, beskar: h.beskar };
    }
    function spend(purpose, action) {
      book("other");
      const done = action(h);
      book(purpose);
      if (done) tick(1000);
      return done;
    }
    // Long-term spending: ship, then gear, then status.
    function invest() {
      for (let i = 0; i < 4; i++)
        while (
          h.modules[i] < 5 &&
          h.credits > 2 * modulePrices[h.modules[i]].credits &&
          h.lp > modulePrices[h.modules[i]].lp &&
          spend("modules", install(i))
        );
      if (h.level >= 60)
        for (let slot = 0; slot < 6; slot++)
          if (!h.gear.some((g) => g.slot === slot && g.tier === 4))
            if (h.gear.length < 36)
              spend("crafting", buy(engine.loot.slots[slot] + " schematic"));
      inventory();
      for (const g of h.gear) {
        if (!g.equipped || g.tier < 2) continue;
        // Green light only for keepers: Beskar, or a few cheap early steps.
        const limit = g.tier === 4 ? 10 : 4;
        while (
          (g.plus ?? 0) < limit &&
          h.credits > 3 * upgradeCost(g).credits &&
          affordable(h, upgradeCost(g)) &&
          spend("upgrades", upgrade(g.id))
        );
      }
      if (h.level < 99 || (chase && h.cosmetics.length > 2)) return;
      for (const { name, price } of cosmetics)
        if (affordable(h, price)) spend("cosmetics", buy(name));
    }
    function act(a) {
      tick(Math.max(0, h.ready - now));
      const n = combat(h, a, now, rng);
      assert.notEqual(n, h, "rejected " + JSON.stringify(a));
      if (full) {
        account = afterAction(account, h, n, now);
        m.bacta += Math.max(0, h.bacta - n.bacta);
        for (const g of gains(h, n).gear)
          if (exclusiveNames.has(g.name)) {
            m.drops++;
            exclusives.add(g.name);
          }
        if (n.wins > h.wins) {
          heroes[active - 1] = n;
          n.crewRank = crewRank(heroes, account.crew);
        }
      }
      for (const k of ["credits", "lp", "beskar", "cells", "ordnance"])
        assert(n[k] >= 0, k);
      h = n;
      tick(300);
    }
    function move(p) {
      if (address(h.place) === address(p)) return;
      assert(free(h, p));
      h = relocate(h, p, now);
      tick(2300);
    }
    function recover(p) {
      move(hub);
      m.hub++;
      assert.equal(h.hp, maxHP(h));
      shop();
      move(p);
    }
    function order(name, ok = true) {
      const o = ok && offers(h).find((v) => v.name === name);
      if (!o || !available(h, o)) return false;
      assert(spend("shop", buy(name)));
      m.bought[name] = (m.bought[name] ?? 0) + 1;
      return true;
    }
    // Runs at Mos Eisley, the only place that sells Quartermaster goods. Ship
    // modules keep first call on LP, gear and cosmetics on Credits.
    function shop() {
      if (!full || h.level < 50) return;
      const reserve = Math.max(
        0,
        ...h.modules.filter((t) => t < 5).map((t) => modulePrices[t].lp),
      );
      // Two Boss Hunter stims between Beskar Caches, which open at Level 60.
      while (h.lp >= reserve + 40000 && order("Beskar Cache")) stims = 0;
      if (
        h.boosts.Boss <= now &&
        (h.level < 60 || stims < 2) &&
        h.lp >= reserve + 8000 &&
        order("Boss Hunter stim")
      )
        stims++;
      order("Sector Scan reset chip", h.lp >= reserve + 3000 && !h.chips);
      if (!craft || h.beskar < 30) return;
      const rich = (n) => h.credits > n;
      order("Bacta Reserve", rich(400000) && h.bacta < 3);
      order("Kyber Overcharge", rich(1000000) && h.boosts.Attack <= now);
      order("Contraband Magnet", rich(1000000) && h.boosts.Loot <= now);
    }
    // Six richer signals in the sector where the hero is hunting.
    function rescan() {
      if (!full || !h.chips || remaining(h, h.place) || !h.place.region) return;
      assert(resetScan(h));
      while (remaining(h, h.place)) {
        const i = story(h);
        assert(explore(i, [1, 1, 1, 1, 0, 0][i])(h));
        tick(3500);
      }
      m.bought.scans = (m.bought.scans ?? 0) + 1;
    }
    function inventory() {
      if (full) {
        while (h.mail.length && claimMail(h));
        for (const g of h.gear) if (known.has(g.name)) seen.add(g.name);
      }
      const weights = marked
        ? { XP: 1, Attack: 1.5, Defense: 2, HP: 2, Evade: 2, Crit: 0.6 }
        : { XP: 2, Attack: 1.5, Defense: 1, HP: 1, Evade: 0.6, Crit: 0.6 };
      const score = (g) =>
        g.tier * 1000 +
        g.rating +
        [...g.perks, ...((full && signature(g)?.stats) || [])].reduce(
          (v, [k, n]) => v + n * (weights[k] ?? 0),
          0,
        );
      const kept = new Set(h.gear.filter((g) => g.equipped).map((g) => g.name));
      for (const g of [...h.gear]) {
        if (g.equipped) continue;
        // First copy of a Level 99 exclusive stays for the collection.
        if (full && exclusiveNames.has(g.name) && !kept.has(g.name)) {
          kept.add(g.name);
          continue;
        }
        const old = h.gear.find((i) => i.equipped && i.slot === g.slot);
        if (old?.plus > 4 && old.tier === g.tier) {
          // Keep the upgraded piece and feed it stronger finds.
          if (
            donorFor(h, old, g) &&
            h.credits > 4 * infusionCost(old, g.rating).credits
          ) {
            if (spend("infusion", infuse(old.id, g.id))) improved();
          } else assert(scrap({ id: g.id })(h));
        } else if (!old || score(g) > score(old)) {
          assert(manage(g.id, "equip")(h));
          improved();
          if (old) assert(scrap({ id: old.id })(h));
        } else assert(scrap({ id: g.id })(h));
        tick(900);
      }
      h.hp = Math.min(h.hp, maxHP(h));
    }
    function medals() {
      heroes[active - 1] = h;
      for (let i = 0; i < 4; i++) {
        const r = !h.badges.includes(i) && claim(heroes, active, i, now);
        if (!r) continue;
        heroes = r;
        h = heroes[active - 1];
        tick(1000);
      }
    }
    function raid() {
      if (event(h, now).seconds < 600 || h.raid.hour === event(h, now).hour)
        return;
      const back = h.place;
      const before = h.deaths;
      while (!event(h, now).qualified) {
        tick(Math.max(0, h.ready - now));
        if (h.hp < maxHP(h) * 0.35) {
          if (address(h.place) === address(hub)) move(sites[1]);
          move(hub);
        }
        const old = { ...h };
        const a =
          h.level >= 5 && h.superAt <= now
            ? "super"
            : h.ordnance > 3
              ? "heavy"
              : "primary";
        if (!strike(h, now, a, rng)) {
          if (event(h, now).seconds < 5) return;
          tick(1000);
        } else if (full) account = afterAction(account, old, h, now);
        tick(300);
      }
      m.raidQualified++;
      m.raidDeaths += h.deaths - before;
      tick(1000);
      if (free(h, back)) move(back);
    }
    function admin() {
      if (elapsed >= nextBreak) {
        now += 23 * 3600000;
        nextBreak += 3600000;
      }
      if (full) {
        heroes[active - 1] = h;
        account = sync(account, heroes, now);
        const due = account.holoMail.filter(claimable);
        if (due.length) {
          book("other");
          for (const { id, credits, beskar } of due) {
            const result = claimMessage(account, h, id);
            account = result.account;
            h = heroes[active - 1] = result.hero;
            mailed.credits += credits;
            mailed.beskar += beskar;
          }
          book("mail");
          tick(1500);
        }
        rescan();
      }
      if (h.level >= 5 && role === "Enforcer") h.spec = "Heavy Gunner";
      if (h.level >= 20) {
        if (checkIn(h, now)) tick(900);
        if (daily(h)) tick(900);
        for (let i = 0; i < 10; i++) if (redeem(h, i, now)) tick(900);
      }
      if (!marked && !h.badges.includes(2) && h.level >= 5) raid();
      for (const name of ships.slice(1))
        if (!h.inventory.includes(name) && buy(name)(h)) tick(1000);
      // Collect Rank 10 stock before changing sides.
      if (full && h.faction >= 0)
        for (let i = 0; i < stock[h.faction].length; i++)
          if (redeemStock(h, i)) tick(1000);
      if (
        h.faction < 0 ||
        (h.rep[h.faction] >= repLimit(h.level) && now >= h.pledgeUntil)
      ) {
        const to = [1, 0, 2].find((i) => h.rep[i] < repLimit(h.level));
        if (to !== undefined && pledge(h, to, now)) tick(1000);
      }
      for (let i = 0; i < 3; i++) if (redeemStock(h, i)) tick(1000);
      if (h.bikes.includes(2)) h.bike = 2;
      if (now >= h.boosts.XP && buy("XP stim")(h)) tick(1000);
      for (const p of sites)
        if (free(h, p) && remaining(h, p)) {
          move(p);
          while (remaining(h, p)) {
            const i = story(h);
            assert(explore(i, [1, 1, 1, 1, 0, 0][i])(h));
            tick(3500);
          }
        }
      inventory();
      while (decode()(h)) {
        tick(1000);
        inventory();
      }
      if (process.env.SPEND !== "off") invest();
      book("other");
      const reds = h.gear.filter((g) => g.tier === 4).length;
      for (const g of h.gear) {
        assert(h.level >= gates[g.tier], "gate broken by " + g.name);
        firstTier[g.tier] ??= h.level;
      }
      if (!firstRed && reds) firstRed = h.level;
      if (!maxRepAt && h.rep.every((n) => n === maxRep)) maxRepAt = h.level;
      if (!fullRed && reds === 6) fullRed = h.level;
      medals();
    }
    // want(enemy) limits the hunt. Otherwise take the weakest on the board.
    function grind(p, want, prepared) {
      if (address(h.place) !== address(p)) move(p);
      if (h.hp < maxHP(h) * (marked ? 0.85 : 0.5)) recover(p);
      let target = null;
      for (let i = 0; !target; i++) {
        if (i > 2000) throw Error("no targets at " + address(p));
        if (i % 10 === 0) tick(900);
        const e = scout(h, now, rng);
        if (!e || (want && !want(e))) continue;
        if (strategy === "random" || want || e.tier === minTier(marked, p))
          target = e;
      }
      if (want && prepared) tick(Math.max(0, h.superAt - now));
      const deaths = h.deaths;
      // Defeat and Flee both block new fights for a while.
      tick(Math.max(0, h.restUntil - now));
      act({ target });
      const tier = h.enemy.tier;
      if (h.enemy.ambush) m.ambush++;
      for (let i = 0; h.enemy; i++) {
        if (i > 300) throw Error("fight stuck");
        // Bail out once Cover is spent. One hit can still end it.
        if (
          strategy !== "random" &&
          !prepared &&
          h.hp < maxHP(h) * 0.22 &&
          h.enemy.coverWait
        ) {
          act("flee");
          m.flee++;
          // Walking to the hub heals fully and overlaps the recovery timer.
          recover(p);
          const wait = Math.max(0, h.restUntil - now);
          m.rest += wait;
          tick(wait);
          return;
        }
        const a = choose(h, false);
        m.shots++;
        if (a === "cover") m.cover++;
        if (a === "super") m.super++;
        if (a === 2) m.heavy++;
        act(a);
      }
      const lost = h.deaths > deaths;
      if (lost) m.defeatWait += Math.max(0, h.restUntil - now);
      m[lost ? "tierLosses" : "tierWins"][tier]++;
      if (lost) deathsHere++;
    }
    function farm() {
      const options = field
        .filter((p) => p.planet < 5 && threat(p) < 99 && free(h, p))
        .map((p) => ({ p, ...forecast(h, p, rng) }));
      const safe = options.filter((o) => o.loss <= 0.05);
      return (safe.length ? safe : options).sort((a, b) =>
        safe.length ? b.rate - a.rate : a.loss - b.loss || b.rate - a.rate,
      )[0].p;
    }
    const report = () => ({
      level: h.level,
      wins: h.wins,
      deaths: h.deaths,
      hours: (elapsed - begin) / 3600000,
      reds: h.gear.filter((g) => g.equipped && g.tier === 4).length,
      credits: h.credits,
      lp: h.lp,
      beskar: h.beskar,
      charted: h.lp + h.lpSpent,
      earned: { ...earned },
      modules: h.modules.join(""),
      plus: h.gear.reduce((n, g) => n + (g.equipped ? (g.plus ?? 0) : 0), 0),
      ranks: h.rep.map(rank),
      at: address(h.place),
    });
    let done,
      final = false,
      stalled = false;
    for (let cycle = 1; ; cycle++) {
      if (cycle > 200000) throw Error(JSON.stringify([seed, marked, report()]));
      if (h.level !== last || cycle % 12 === 0 || final) admin();
      if (h.level !== last || deathsHere > 2) {
        farmAt = null;
        deathsHere = 0;
      }
      if (h.level !== last) {
        last = h.level;
        if ([2, 5, 10, 15, 20, 25, 30, 40, 50, 68, 75, 90, 99].includes(last)) {
          m.levels[last] = report();
          heroes[active - 1] = h;
          checkpoint();
        }
      }
      if (marked && h.level >= 50) break;
      if (marked && report().hours > dmHours) {
        stalled = true;
        break;
      }
      if (h.level < 99) {
        farmAt ??= farm();
        grind(farmAt);
        continue;
      }
      final = true;
      const missing = names.findIndex((n) => (h.dossiers[n] ?? 0) < 99);
      const open = sites.find(
        (p) => p.planet >= 5 && !sectorStatus(h, address(p)).cleared,
      );
      if (
        missing < 0 &&
        !open &&
        report().reds === 6 &&
        h.badges.length >= 3 &&
        h.rep.every((n) => n === maxRep)
      ) {
        done ??= report().hours;
        if (
          exclusives.size === exclusiveNames.size ||
          report().hours >= done + chase
        )
          break;
        // Alternate between the two exclusive planets, taking Tier III.
        const goal = [5, 6].find((planet) =>
          sets
            .find((s) => s.planet === planet)
            .pieces.some((p) => !exclusives.has(p.name)),
        );
        grind(sites.find((p) => p.planet === (goal ?? 5)));
        continue;
      }
      if (missing >= 0 && missing < 9)
        grind(
          field
            .filter((p) => p.planet < 5 && pools[p.planet].includes(missing))
            .sort((a, b) => threat(a) - threat(b))[0],
          (e) =>
            e.name === names[missing] && (strategy === "random" || e.tier < 4),
        );
      else if (h.ordnance < 5) grind(sites[1]);
      else if (open) {
        const s = sectorStatus(h, address(open));
        const tier = s.v < quota.v ? 5 : s.iv < quota.iv ? 4 : 3;
        if (tier > 3 && h.wins % 5 === 4) grind(sites[1]);
        else grind(open, (e) => e.tier === tier, tier > 3);
      } else {
        grind(
          sites.find(
            (p) =>
              p.planet >= 5 &&
              (missing < 0 || pools[p.planet].includes(missing)),
          ),
          missing < 0 ? null : (e) => e.name === names[missing] && e.tier === 3,
        );
      }
    }
    medals();
    return {
      role,
      ...m,
      ...report(),
      firstRed,
      fullRed,
      firstTier,
      maxRepAt,
      prestige: h.rimRank,
      spent,
      cosmetics: h.cosmetics.length,
      exclusives: full
        ? [...exclusives]
        : h.gear.concat(h.mail).filter((g) => g.set !== undefined).length,
      catalog: seen.size,
      factionItems: h.rewards.filter((i) => i > 8).length,
      mailed,
      done,
      gearHeld: h.gear.length + h.mail.length,
      stalled,
      power: power(h),
    };
  }
  const main = play(false);
  const hard = chase ? undefined : play(true);
  active = 1;
  const bytes = checkpoint();
  const result = progress(heroes[0]);
  if (process.env.SAVES)
    writeFileSync(
      process.env.SAVES + "/seed" + String(seed).padStart(3, "0") + ".json",
      JSON.stringify({
        version: 7,
        state: { heroes, active, profile: account },
      }),
    );
  return {
    seed,
    strategy,
    main,
    hard,
    checks,
    bytes,
    battles: account?.totalBattles,
    crew: heroes[0].crewRank,
    inbox: account?.holoMail.length,
    progress: result.percent,
    text: result.text,
    ranks: heroes[0].rep.map(rank),
  };
}
for (let i = +process.argv[2]; i <= +process.argv[3]; i++)
  console.log(JSON.stringify(simulate(i)));
