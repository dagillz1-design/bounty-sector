import { expendable } from "./workbench.ts";
import type { Hero } from "./store";
import { gates, rarityCap } from "./progression.ts";
import {
  box,
  grant,
  bikes,
  nav,
  boost,
  capacity,
  rarity,
  today,
  track,
  type Perk,
} from "./loot.ts";
import { address, remaining, ships, planets } from "./world.ts";
export type Transaction = (h: Hero) => string | false;
export type Currency = "credits" | "marks" | "beskar";
export type Offer = {
  vendor: string;
  name: string;
  detail: string;
  cost: number;
  currency: Currency;
  owned?: boolean;
  level?: number;
  apply: (h: Hero) => void;
};
export const vendors = [
  "Hutt Black Market",
  "The Slicer",
  "Guild Handler",
  "Limited Emblems",
  "Stim / Booster Shop",
  "Holo-Courier",
  "Jawa Sandcrawler",
  "Shipwright",
];
export function offers(h: Hero) {
  const list: Offer[] = [];
  function add(
    v: number,
    name: string,
    detail: string,
    cost: number,
    currency: Currency,
    apply: Offer["apply"],
    owned = false,
    level = 1,
  ) {
    list.push({
      vendor: vendors[v],
      name,
      detail,
      cost,
      currency,
      apply,
      owned,
      level,
    });
  }
  function item(
    v: number,
    name: string,
    slot: number,
    tier: number,
    price: number,
    currency: Currency,
    perks: Perk[],
  ) {
    add(
      v,
      name,
      name === "Training Blaster"
        ? "Primary • fixed 1 damage for farming"
        : describe(perks),
      price,
      currency,
      (x) => grant(x, tier, slot, name, perks),
      false,
      gates[tier],
    );
  }
  item(2, "Training Blaster", 0, 0, 10, "credits", []);
  item(2, h.role + " Armor", 3, 1, 80, "credits", [
    ["HP", 5],
    [
      h.role === "Smuggler"
        ? "XP"
        : h.role === "Enforcer"
          ? "Defense"
          : "Attack",
      5,
    ],
  ]);
  item(2, "Guild Helmet", 4, 1, 2, "marks", [
    ["Defense", 5],
    ["Crit", 3],
  ]);
  item(6, "Scrap Pistol", 0, 0, 85, "credits", [
    ["Attack", 4],
    ["Credits", 2],
  ]);
  item(6, "Dune Carbine", 0, 1, 170, "credits", [
    ["Attack", 6],
    ["Crit", 3],
  ]);
  item(0, "Pyke Disruptor", 1, 2, 3, "beskar", [
    ["Attack", 6],
    ["XP", 4],
    ["Evade", 3],
    ["Crit", 3],
  ]);
  bikes
    .slice(0, 2)
    .forEach((b, i) =>
      add(
        0,
        b.name,
        describe(b.perks),
        i + 2,
        "beskar",
        (x) => x.bikes.push(i),
        h.bikes.includes(i),
      ),
    );
  add(
    3,
    "Twin Suns",
    "Golden insignia on your hero row",
    1,
    "beskar",
    (x) => (x.emblem = true),
    h.emblem,
  );
  for (const key of ["XP", "Credits"] as const)
    add(
      4,
      key + " stim",
      "+50% for 15 minutes • stacks duration",
      1,
      "beskar",
      (x) => (x.boosts[key] = Math.max(Date.now(), x.boosts[key]) + 900000),
    );
  ships.forEach((name, i) => {
    if (i)
      add(
        7,
        name,
        "Route to " + planets[i].name,
        250 * i * i,
        "credits",
        (x) => x.inventory.push(name),
        h.inventory.includes(name) || h.inventory.includes("Starship"),
        5,
      );
  });
  return list;
}
export function buy(name: string): Transaction {
  return (h) => {
    const o = offers(h).find((v) => v.name === name);
    if (!o || o.owned || h[o.currency] < o.cost || h.level < (o.level ?? 1))
      return false;
    h[o.currency] -= o.cost;
    const n = h.mail.length;
    o.apply(h);
    return (
      "Purchased " + name + (h.mail.length > n ? " • sent to Holo-Courier" : "")
    );
  };
}
export function decode(tier?: number): Transaction {
  return (h) => {
    // Boxes above the hero's gate stay sealed until the level is reached.
    const top = rarityCap(h.level);
    if (tier !== undefined && tier > top) return false;
    if (!h.boxes.some((n, i) => n && i <= top && (tier ?? i) === i))
      return false;
    const n = h.mail.length;
    const items = [];
    for (let i = top; i >= 0; i--) {
      const amount = tier === undefined ? h.boxes[i] : Number(tier === i);
      for (let j = 0; j < amount && items.length < 36; j++) {
        items.push(grant(h, i));
        h.boxes[i]--;
        h.contraband--;
      }
    }
    h.unread = h.contraband;
    return (
      (items.length === 1
        ? "Decoded " + items[0].name
        : "Decoded " + items.length + " items") +
      (h.mail.length > n
        ? " • " + (h.mail.length - n) + " sent to Holo-Courier"
        : "")
    );
  };
}
export function manage(
  id: number,
  action: "sell" | "lock" | "equip",
): Transaction {
  return (h) => {
    const g = h.gear.find((x) => x.id === id);
    if (!g) return false;
    if (action === "sell") {
      if (!expendable(h, g)) return false;
      h.gear = h.gear.filter((x) => x.id !== id);
      h.credits += g.value;
      return "Sold " + g.name + " • +" + g.value + " Cr";
    }
    if (action === "lock") {
      g.locked = !g.locked;
      return (g.locked ? "Locked " : "Unlocked ") + g.name;
    }
    for (const x of h.gear)
      if (x.slot === g.slot) x.equipped = x === g && !x.equipped;
    return (g.equipped ? "Equipped " : "Removed ") + g.name;
  };
}
export const describe = (perks: Perk[]) =>
  perks
    .map(
      ([k, v]) => (v > 0 ? "+" : "") + v + (k === "Defense" ? " " : "% ") + k,
    )
    .join(" · ");
export const claimMail: Transaction = (h) => {
  const items = h.mail.slice(0, capacity - h.gear.length);
  h.mail = h.mail.slice(items.length);
  if (!items.length) return false;
  h.gear.push(...items);
  return "Claimed " + items.length + " items";
};
export const daily: Transaction = (h) => {
  if (
    h.claimed ||
    h.day !== today(Date.now()) ||
    h.dailyKills < 5 ||
    h.level < 20
  )
    return false;
  h.claimed = true;
  h.beskar++;
  return "Daily bounty • +1 Beskar Ingot";
};
export const mission: Transaction = (h) => {
  if (h.wins < 5 * (h.missions + 1)) return false;
  h.missions++;
  h.marks += 2;
  const tier = Math.min(2, rarityCap(h.level));
  grant(h, tier, 5, "Guild Field Cloak", undefined, true);
  return "+2 Guild Marks • cloak sent to Holo-Courier";
};
export const stories = [
  [
    "A customs cutter tails your spice shipment.",
    "Bribe the port crew",
    "A false manifest gets the cargo through.",
    "Hide in the ravine",
    "You chart an unmarked escape route.",
  ],
  [
    "A cantina card game turns into a standoff.",
    "Split the pot",
    "Both crews walk away with a share.",
    "Follow the dealer",
    "You recover a case beneath the table.",
  ],
  [
    "A damaged astromech repeats a distress signal.",
    "Trace the signal",
    "The signal reveals a hidden landing pad.",
    "Crack its memory",
    "A locker opens in the repair bay.",
  ],
  [
    "A courier needs passage past a blockade.",
    "Carry the parcel",
    "The buyer pays without asking questions.",
    "Search the hold",
    "A loose panel reveals a hidden cache.",
  ],
  [
    "A bounty hunter corners your contact.",
    "Offer a decoy",
    "Your contact shares a smuggling route.",
    "Negotiate a truce",
    "The broker pays a peacekeeping fee.",
  ],
  [
    "A salvage beacon blinks inside a wreck.",
    "Open the vault",
    "The blast door slides open on a sealed crate.",
    "Download the charts",
    "You salvage navigation coordinates.",
  ],
  [
    "A patrol drone shadows a rooftop exchange.",
    "Sell its flight log",
    "A lookout pays for the patrol schedule.",
    "Follow it home",
    "You map the watch station’s blind spots.",
  ],
  [
    "Two crews claim a freighter with forged papers.",
    "Broker a split",
    "Both captains pay your fee.",
    "Open the hidden hold",
    "An unlisted crate sits behind the fuel cells.",
  ],
  [
    "A nav buoy broadcasts coordinates in reverse.",
    "Correct the signal",
    "You recover a shortcut through customs.",
    "Trace its owner",
    "An abandoned cargo pod answers your ping.",
  ],
  [
    "An underground race needs one more pilot.",
    "Run the course",
    "You slip past the favorite on the last turn.",
    "Inspect the pit lane",
    "A mechanic trades you a sealed package for your silence.",
  ],
  [
    "A dockworker offers you a stolen security pass.",
    "Scout the checkpoint",
    "You find an unguarded service tunnel.",
    "Return it quietly",
    "The shift captain pays a discreet reward.",
  ],
  [
    "A failing shield generator hides a dead drop.",
    "Divert the power",
    "You lift a crate from the exposed cache.",
    "Read the maintenance log",
    "A second drop site appears on your map.",
  ],
];
export function story(h: Hero) {
  return (
    (6 -
      remaining(h.scans, h.place) +
      h.place.site +
      3 * h.place.planet +
      2 * h.place.region) %
    stories.length
  );
}
export function explore(index: number, choice: number): Transaction {
  return (h) => {
    const key = address(h.place);
    if (!remaining(h.scans, h.place) || story(h) !== index) return false;
    h.scans[key] = (h.scans[key] ?? 0) + 1;
    const reward = ["cl", "cb", "lb", "cb", "lc", "bl"][index % 6][choice];
    let result = "";
    if (reward === "c") {
      const n = Math.round(
        (h.role === "Smuggler" ? 63 : 60) * (1 + boost(h, "Credits") / 100),
      );
      h.credits += n;
      result = n + " Credits";
    } else if (reward === "l") {
      const lp = nav(h, 8);
      h.lp += lp;
      track(h, Date.now(), "LP", lp);
      result = lp + " LP";
    } else {
      const tier = box(
        h,
        Math.random() < (h.badges.includes(2) ? 0.26 : 0.25) ? 2 : 1,
      );
      result = rarity[tier] + " Sealed Contraband";
    }
    return stories[index][2 + choice * 2] + " • +" + result;
  };
}
