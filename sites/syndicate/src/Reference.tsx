import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, Search } from "lucide-react";
import { backend, boards, type Standing } from "./GameBackendService";
import {
  ambushChance,
  ambushHeat,
  defeatMs,
  fleePercent,
  names,
  pools,
  recoveryMs,
  threat,
} from "./combat";
import { useClock } from "./Events";
import { event, hourMs, bossAt } from "./endgame";
import { initial } from "./hero";
import { codex, rarityGuide, type CatalogEntry } from "./codex";
import { colors, rolls } from "./loot";
import { ItemIcon, ItemTag } from "./components/ItemIcon";
import { ContrabandIcon } from "./components/ContrabandIcon";
import { Portrait } from "./Portrait";
import { maxLevel, prestigeCap } from "./progression";
import { raidHits, raidShare } from "./syndicates";
import { patchLogs, version } from "./patchLogs";
import { useAccount, type Hero } from "./store";
import { minTier, planets, requirement } from "./world";
import "./profile.css";

type Go = (page: string) => void;
const manual: [string, string[]][] = [
  [
    "Combat",
    [
      "Pick a target, then tap a weapon. Every attack that leaves an enemy standing draws return fire.",
      "Primary has unlimited ammo. Special deals 2× damage and uses a cell. Heavy deals 8× and uses a round.",
      "Each kill returns one Special Cell, and about three in ten return a Heavy round. Every fifth kill is a boss, which always drops one.",
      "Take Cover has a 65% chance to heal. Repeat attempts in the same fight restore less.",
      `Flee restores ${fleePercent}% HP, then you recover for ${recoveryMs / 1000} seconds. Defeat sends you to Mos Eisley and blocks fights for ${defeatMs / 1000} seconds. You keep all gear.`,
      "Subclasses and their Supers unlock at Level 5. Supers share a 3-minute cooldown.",
    ],
  ],
  [
    "Shields",
    [
      "Enemy shields must fall before HP does. Primary weapons deal half damage to them.",
      "Special weapons deal double damage to shields. They also deal double damage to droids.",
      "Your own shield absorbs hits before your HP. Each patrol kill restores up to 18 points, to a maximum of 25.",
    ],
  ],
  [
    "Imperial Heat",
    [
      "Each patrol kill adds 10% Heat, up to 100%.",
      "Heat brings tougher tiers and up to 25% harder hits. It also adds up to 40% more LP and a 50% better Contraband chance.",
      `Above ${ambushHeat}% Heat, a target has a ${ambushChance * 100}% chance to be an ambush by a stronger enemy.`,
      "Travel or defeat resets Heat to zero.",
    ],
  ],
  [
    "Death Mark",
    [
      "Choose Death Mark when you create a hero. It cannot be changed later.",
      "Enemies hit three times as hard, and most sectors field a higher minimum tier.",
      "Kills pay double renown. Reaching Level 50 with a Death Mark hero opens the Deathless Triumph.",
    ],
  ],
  [
    "The Slicer",
    [
      "The Slicer opens Sealed Contraband and turns it into gear.",
      "Each rarity has a minimum level. Boxes above your level stay sealed until you reach it.",
      "Tap a color in the Bulk Decrypt bar to open up to 36 boxes of that rarity at once.",
      "Every rarity draws from its own list of named gear. Search the Rim Database to see them all.",
      "Higher Power improves perk rolls, so equip your best gear before you decode.",
      "Gear that does not fit your inventory waits at the Holo-Courier.",
    ],
  ],
  [
    "Prestige",
    [
      `Level ${maxLevel} is the cap. XP earned after that becomes Outer Rim Prestige.`,
      `Each rank adds 1% Max HP, Attack and Rare Drop Rate, up to ${prestigeCap}%. Ranks past ${prestigeCap} still count on your badge.`,
      "Nothing resets. You keep your level, gear and progress.",
    ],
  ],
  [
    "World Bosses",
    [
      "A new boss arrives every hour. XP and Credits pay on every attack.",
      `Deal ${raidShare}% of its HP or land ${raidHits} attacks to qualify for Beskar, Contraband and Triumph credit.`,
      "A payout summary reaches your Holo-Mail when the hour ends.",
    ],
  ],
  [
    "Daily streak and Holo-Mail",
    [
      "Open the game once per calendar day to extend your login streak. The reward arrives in Holo-Mail.",
      "Rewards grow from 100 to 700 Credits over seven days. Every seventh day adds a Beskar Ingot.",
      "This streak covers your whole account. Daily Rewards, from Level 20, is a separate check-in for each hero.",
    ],
  ],
];
export function FieldManual() {
  return (
    <div className="manual">
      {manual.map(([title, lines]) => (
        <details key={title}>
          <summary>
            {title} <ChevronRight size={18} />
          </summary>
          <ul>
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

type Entry = {
  group: "Planets" | "Enemies" | "Rarities" | "Gear";
  name: string;
  lines: string[];
  color?: string;
  art?: string;
  icon?: CatalogEntry["icon"];
  crate?: number;
};
const roman = ["", "I", "II", "III", "IV", "V"];
function database(h: Hero): Entry[] {
  return [
    ...planets.flatMap((p, planet) =>
      p.regions.map((r, region) => {
        const zones = r.sites.map((_, site) =>
          threat({ planet, region, site }),
        );
        const safe = !planet && !region;
        const locked = requirement(h, planet, region);
        const tiers = r.sites.map((_, site) =>
          minTier(h.marked, { planet, region, site }),
        );
        return {
          group: "Planets" as const,
          name: p.name + " · " + r.name,
          lines: [
            r.sites.join(", "),
            safe
              ? "Safe zone. Full recovery and all vendors."
              : `Threat Lv ${[...new Set([Math.min(...zones), Math.max(...zones)])].join("–")} · Tier ${roman[Math.min(...tiers)]} and above`,
            locked ?? "Open to your active hero",
          ],
        };
      }),
    ),
    ...names.map((name, i) => ({
      group: "Enemies" as const,
      name,
      art: name,
      lines: [
        "Found on " +
          pools
            .flatMap((pool, p) => (pool.includes(i) ? [planets[p].name] : []))
            .join(", "),
        (/Droid|Imperial|Death Trooper/.test(name)
          ? "Always shielded"
          : "Shielded from Tier II") +
          (name.includes("Droid")
            ? " · Takes double damage from Special weapons"
            : ""),
        `Dossier Lv ${h.dossiers[name] ?? 0} / 99`,
      ],
    })),
    ...rarityGuide.map(({ name, tier, level }) => ({
      group: "Rarities" as const,
      name,
      color: colors[tier],
      crate: tier,
      lines: [`Unlocks at Level ${level}`, `${rolls[tier]} random perks`],
    })),
    ...codex(h).map(({ name, detail, source, tier, icon, crate }) => ({
      group: "Gear" as const,
      name,
      color: tier === undefined ? undefined : colors[tier],
      lines: [detail, source],
      icon,
      crate,
    })),
  ];
}
const groups = ["All", "Planets", "Enemies", "Rarities", "Gear"] as const;
const visitor: Hero = {
  ...initial("Bounty Hunter"),
  role: "Bounty Hunter",
  species: "Human",
  marked: false,
  id: 1,
  level: 1,
  xp: 0,
};
export function RimDatabase({ h = visitor }: { h?: Hero }) {
  const [query, search] = useState("");
  const [group, filter] = useState<(typeof groups)[number]>("All");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = database(h).filter((e) => {
    const text = [e.group, e.name, ...e.lines].join(" ").toLowerCase();
    return (
      (group === "All" || e.group === group) &&
      words.every((w) => text.includes(w))
    );
  });
  return (
    <section className="database">
      <div className="search">
        <label>
          <Search size={18} />
          <input
            type="search"
            aria-label="Search the Rim Database"
            placeholder="Search planets, enemies, gear"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Tabs names={groups} value={group} pick={filter} />
        <small role="status">
          {found.length} {found.length === 1 ? "entry" : "entries"}
        </small>
      </div>
      {found.map((e) => (
        <article key={e.group + e.name} className="record">
          {e.art && (
            <span className="record-art">
              <Portrait name={e.art} />
            </span>
          )}
          {e.crate !== undefined ? (
            <ContrabandIcon tier={e.crate} />
          ) : (
            e.icon && <ItemIcon {...e.icon} />
          )}
          <div className="grow">
            <strong style={{ color: e.color }}>{e.name}</strong>{" "}
            <ItemTag tag={e.icon?.tag} />
            {e.lines.map((line) => (
              <small key={line}>{line}</small>
            ))}
          </div>
        </article>
      ))}
      {!found.length && <p>No records match “{query}”.</p>}
    </section>
  );
}
function Tabs<T extends string>({
  names,
  value,
  pick,
}: {
  names: readonly T[];
  value: T;
  pick: (v: T) => void;
}) {
  return (
    <div className="tabs">
      {names.map((name) => (
        <button
          key={name}
          aria-pressed={name === value}
          onClick={() => pick(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function MostWanted() {
  const [board, set] = useState<(typeof boards)[number]>("Power");
  const [list, fill] = useState<Standing[]>([]);
  useEffect(() => {
    let live = true;
    backend.leaderboard(board).then(
      (next) => live && fill(next),
      () => live && fill([]),
    );
    return () => {
      live = false;
    };
  }, [board]);
  return (
    <section className="database">
      <div className="search">
        <Tabs names={boards} value={board} pick={set} />
      </div>
      {!backend.online && (
        <p>
          Your heroes against simulated rivals. Other players appear here when
          online play opens.
        </p>
      )}
      {board === "Death Mark" && !list.some((s) => s.kind === "you") && (
        <p>Create a Death Mark hero to enter this board.</p>
      )}
      <ol className="standings">
        {list.map((s, i) => (
          <li key={s.key} data-you={s.kind === "you"}>
            <b>{i + 1}</b>
            <span className="grow">
              {s.name}
              <small>{s.detail}</small>
            </span>
            <strong>
              {(board === "Level" || board === "Death Mark") && "Lv "}
              {board === "Prestige" && "✦ "}
              {s.score.toLocaleString("en-US")}
            </strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

const Notice = ({
  title,
  children,
  tag,
}: {
  title: string;
  tag: string;
  children: ReactNode;
}) => (
  <article className="tile notice-card">
    <span className="eyebrow">{tag}</span>
    <strong>{title}</strong>
    {children}
  </article>
);
const bulletin = [
  [
    "Wuher's bar rules",
    "No droids, no blasters on the counter, and nobody asks who is paying.",
  ],
  [
    "Looking for a pilot",
    "Quiet run past a customs cutter. Bring your own ship and a short memory.",
  ],
  [
    "Tip from the Handler",
    "New hunters keep a Training Blaster equipped to stretch weak targets for XP.",
  ],
];
export function CantinaBoard({ h, go }: { h?: Hero; go: Go }) {
  const now = useClock();
  const hour = Math.floor(now / hourMs);
  const boss = h && event(h, now),
    current = bossAt(hour),
    next = bossAt(hour + 1);
  const left = Math.ceil((hourMs - (now % hourMs)) / 60000);
  const day = 24 * hourMs,
    reset = Math.ceil((day - (now % day)) / 60000);
  return (
    <div className="profile">
      <h3>Announcements</h3>
      <Notice tag="Patch notes" title={version + " is live"}>
        <span>{patchLogs[0].notes[0]}</span>
        <button className="link" onClick={() => go("Patch Logs")}>
          Read the patch logs <ChevronRight size={16} />
        </button>
      </Notice>
      <h3>Active sector events</h3>
      <Notice tag={"World Boss · " + current.planet} title={current.name}>
        <span>
          {boss && !boss.hp ? "Defeated" : "Active"} · {next.name} arrives in{" "}
          {left} min
        </span>
        {h && (
          <button className="link" onClick={() => go("World Boss")}>
            Join the hunt <ChevronRight size={16} />
          </button>
        )}
      </Notice>
      <Notice tag="Daily bounties" title="Bounty Board">
        <span>
          Ten pucks refresh in {Math.floor(reset / 60)}h {reset % 60}m
        </span>
        {h && h.level >= 20 ? (
          <button className="link" onClick={() => go("Bounty Board")}>
            Open the board <ChevronRight size={16} />
          </button>
        ) : (
          <span>Unlocks at Level 20</span>
        )}
      </Notice>
      <h3>Community bulletin</h3>
      {bulletin.map(([title, text]) => (
        <Notice key={title} tag="Pinned" title={title}>
          <span>{text}</span>
        </Notice>
      ))}
      <p>Player posts open here with online play.</p>
    </div>
  );
}

export function PatchLogs() {
  return (
    <div className="profile">
      <section className="tile banner">
        <span className="eyebrow">Game version</span>
        <strong>{version}</strong>
        <span>Progress saves automatically on this device.</span>
      </section>
      <h3>Patch history</h3>
      <div className="manual">
        {patchLogs.map(({ name, date, notes }, i) => (
          <details key={name} open={!i}>
            <summary>
              <span>
                {name} <small>{date}</small>
              </span>
              <ChevronRight size={18} />
            </summary>
            <ul>
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <h3>Credits</h3>
      <div className="tile">
        <small>Opening theme · Lawless Horizon</small>
        <small>UI sounds · JDSherbert, Sci Fi UI SFX Pack</small>
        <small>Icons · Lucide</small>
        <small>
          Unofficial fan project. Star Wars and related names belong to
          Lucasfilm Ltd.
        </small>
      </div>
    </div>
  );
}
