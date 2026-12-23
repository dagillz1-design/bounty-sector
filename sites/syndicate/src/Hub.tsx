import { factions, rank } from "./syndicates";
import { crestOf, titleOf } from "./cosmetics";
import { recovery, threat } from "./combat";
import { Banner } from "./Events";
import { progress } from "./endgame";
import { useState, useRef, type ReactNode } from "react";
import {
  Star,
  CalendarDays,
  Globe,
  BookOpen,
  Navigation,
  Backpack,
  Layers,
  ChevronRight,
  Check,
  Package,
  Cpu,
  ShieldCheck,
  Award,
  Syringe,
  Mail,
  Truck,
  Hammer,
  Crosshair,
  UserRoundPlus,
} from "lucide-react";
import { PrestigeBadge } from "./Prestige";
import { useAccount, type Hero, roles } from "./store";
import { Helmet } from "./Helmet";
import {
  clearText,
  charted,
  address,
  remaining,
  requirement,
  planets,
  dunes,
} from "./world";
import "./hub.css";
type Props = { hero: Hero; go: (page: string) => void };
const vendors = [
  ["Hutt Black Market", "Special Gear + Speeder Bikes for Beskar", Package],
  ["The Slicer", "Decode Sealed Contraband for Gear", Cpu],
  ["Guild Handler", "Hey! Buy some gear here first.", ShieldCheck],
  ["Limited Emblems", "Titles and Emblems for high rollers", Award],
  ["Stim / Booster Shop", "Powerful Boosters for Beskar", Syringe],
  ["Holo-Courier", "Items you have received", Mail],
  ["Shipwright", "Docking Bay 94 • Starships and modules", Navigation],
  ["Jawa Sandcrawler", "Basic blasters to get you started", Truck],
  ["Nav-Data Quartermaster", "Caches and stims for LP from level 50", Globe],
  ["Fabricator", "Craft endgame gear and supplies from level 50", Hammer],
] as const;
function Line({
  icon,
  title,
  sub,
  value,
  action,
  locked,
  current,
}: {
  icon?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  value?: ReactNode;
  action?: () => void;
  locked?: string;
  current?: boolean;
}) {
  const Tag = action ? "button" : "div";
  return (
    <Tag
      className="entry"
      disabled={!!locked}
      aria-current={current ? "location" : undefined}
      onClick={action}
    >
      <span className="symbol">{current ? <Check /> : icon}</span>
      <span className="copy">
        <span>{title}</span>
        {sub && <small>{sub}</small>}
      </span>
      {(locked || value != null) && (
        <span className="value">{locked || value}</span>
      )}
      {action && <ChevronRight size={18} />}
    </Tag>
  );
}
export function Hub({ hero: h, go }: Props) {
  const { heroes, profile } = useAccount();
  const ref = useRef<HTMLDialogElement>(null);
  const [info, set] = useState(["", ""]);
  function show(title: string, body: string) {
    set([title, body]);
    ref.current?.showModal();
  }
  const travel = () => go("Change Location");
  const left = remaining(h, h.place);
  const done = h.visited.some((v) => v.includes(" : Dune Sea : "));
  const summary = progress(h);
  const objective = !done
    ? [
        "Travel to the Dune Sea",
        "Choose a patrol sector on Tatooine.",
        "Change Location",
      ]
    : h.wins < 3
      ? [
          "Recover the Sand-Filter",
          h.wins + " / 3 kills · Patrol the Dune Sea",
          "Change Location",
        ]
      : h.wins >= 5 * (h.missions + 1)
        ? [
            "Collect your guild reward",
            "Claim your marks and cloak",
            "Guild Handler",
          ]
        : h.level < 5
          ? ["Reach level 5", "Unlock subclasses and the Shipwright", "Hero"]
          : !h.inventory.some((x) =>
                [
                  "Starship",
                  "Z-95",
                  "YT-1300",
                  "Firespray",
                  "Mandalorian Fang",
                ].includes(x),
              )
            ? [
                "Buy a starship",
                "Visit the Shipwright to unlock a new planet",
                "Shipwright",
              ]
            : h.level < 20
              ? [
                  "Reach level 20",
                  "Unlock daily bounties and rewards",
                  "Change Location",
                ]
              : [
                  "Hunt daily bounties",
                  "Earn Guild Marks and legendary gear",
                  "Bounty Board",
                ];
  return (
    <div className="hub">
      {h.log[0]?.includes("Defeated •") && (
        <div role="alert" className="save-warning">
          {h.log[0]}
        </div>
      )}
      <h3>
        Welcome <span>{profile.callsign}</span> - Active Hero
      </h3>
      <Line
        icon={<Helmet i={roles.indexOf(h.role)} />}
        title={
          <>
            {[crestOf(h), h.species].filter(Boolean).join(" ") +
              " " +
              h.role +
              " " +
              h.level}{" "}
            <PrestigeBadge h={h} />
          </>
        }
        sub={titleOf(h)}
        value={h.hp + " HP"}
        action={() => go("Hero")}
      />
      <Line
        icon={<Star fill="currentColor" />}
        title="Game Progress"
        value={summary.percent}
        action={() => show("Game Progress", summary.text)}
      />
      <Banner h={h} go={go} />
      <Line
        icon={<ShieldCheck />}
        title="Syndicates"
        sub={
          h.faction < 0
            ? "Pledge allegiance"
            : factions[h.faction].name + " · Rank " + rank(h.rep[h.faction])
        }
        action={() => go("Syndicates")}
      />
      <Line
        icon={<Award />}
        title="Triumphs"
        value={h.badges.length + " / 4"}
        action={() => go("Triumphs")}
      />
      <Line
        icon={<Crosshair />}
        title="Bounty Board"
        locked={h.level < 20 ? "Unlocks at Lv 20" : undefined}
        action={() => go("Bounty Board")}
      />
      <Line
        icon={<CalendarDays />}
        title="Daily Rewards"
        locked={h.level < 20 ? "Unlocks at Lv 20" : undefined}
        action={() => go("Daily Rewards")}
      />
      <Line
        icon={<UserRoundPlus />}
        title="Create a Hero"
        action={() => go("Create Character")}
      />
      <Line icon={<Globe />} title={address(h.place)} action={travel} />
      {!!(h.place.planet || h.place.region) && (
        <button className="create" onClick={() => go("Patrol")}>
          {h.enemy ? "Resume combat" : "Patrol Sector"} · {h.heat}% heat
        </button>
      )}
      <h3>Goal &amp; Mission</h3>
      <Line
        icon={<Crosshair />}
        title={<span className="text-amber-300">{objective[0]}</span>}
        sub={objective[1]}
        action={() => go(objective[2])}
      />
      <h3>Available Vendors</h3>
      {vendors.map(([name, sub, Icon], i) => (
        <Line
          key={name}
          icon={
            <span className="diamond">
              <Icon />
            </span>
          }
          title={
            <span style={{ color: ["#ff842d", "", "#ffc732"][i] }}>{name}</span>
          }
          sub={
            <>
              {i === 7 && (
                <span className="block text-yellow-300">
                  Sale! All inventory 15% off.
                </span>
              )}
              {sub}
            </>
          }
          value={
            i === 1 && h.contraband ? (
              <b className="badge">{h.contraband}</b>
            ) : i === 5 && h.mail.length ? (
              <b className="badge">{h.mail.length}</b>
            ) : null
          }
          action={() => {
            go(name);
          }}
        />
      ))}
      <h3>What do you want to do?</h3>
      <Line
        icon={<Navigation />}
        title="Go somewhere else & Patrol"
        sub="Patrol and kill enemies to advance"
        action={travel}
      />
      <Line
        icon={<BookOpen />}
        title={"Scan this sector (" + left + " Left)"}
        action={() => go("Sector scan")}
      />
      <Line
        icon={<Backpack />}
        title="Go to My Inventory"
        value={h.gear.length}
        action={() => go("My Inventory")}
      />
      <Line
        icon={<Layers />}
        title="Go to Dossiers"
        action={() => go("Dossiers")}
      />
      <h3>Game Stats</h3>
      {Object.entries({
        Generation: "Season 1",
        "Prestige Rank": h.rimRank,
        Renown: h.prestige,
        "Active Heroes": heroes.length,
        Credits: h.credits.toLocaleString("en-US"),
        "Nav-Data (LP)": h.lp.toLocaleString("en-US"),
        Beskar: h.beskar,
        "Guild Marks": h.marks,
      }).map(([title, value]) => (
        <Line key={title} title={title} value={value} />
      ))}
      <dialog ref={ref}>
        <h2>{info[0]}</h2>
        <p>{info[1]}</p>
        <button className="create" onClick={() => ref.current?.close()}>
          Close
        </button>
      </dialog>
    </div>
  );
}
export function Locations({ hero: h, go }: Props) {
  const travel = useAccount((s) => s.travel);
  const [planet, P] = useState(h.place.planet);
  const [region, R] = useState(h.place.region);
  const p = planets[planet],
    r = p.regions[region];
  return (
    <div className="map">
      <Line title={address(h.place)} icon={<Globe />} />
      <Line
        title="Nav-Data (LP)"
        sub={
          h.lpSpent
            ? charted(h).toLocaleString("en-US") +
              " charted in total · spending never locks a sector"
            : undefined
        }
        value={h.lp.toLocaleString("en-US")}
        icon={<Navigation />}
      />
      <p>
        Visit the Shipwright at Level 5 to travel to new planets! Earn Nav-Data
        by killing enemies to unlock new areas!
      </p>
      <p className="text-green-400">
        Select a planet, region and destination to travel.
      </p>
      <h3>Planets</h3>
      {planets.map(({ name }, i) => (
        <Line
          key={name}
          current={i === h.place.planet}
          title={name}
          sub={
            i > 0
              ? "Threat Lv " +
                threat({ planet: i, region: 0, site: 0 }) +
                "–" +
                threat({
                  planet: i,
                  region: 0,
                  site: planets[i].regions[0].sites.length - 1,
                })
              : undefined
          }
          locked={requirement(h, i)}
          action={() => {
            P(i);
            R(i === h.place.planet ? h.place.region : 0);
            document.getElementById("regions")?.scrollIntoView();
          }}
        />
      ))}
      <h3 id="regions">{p.name}</h3>
      {p.regions.map(({ name, sites }, i) => (
        <Line
          key={name}
          current={planet === h.place.planet && i === h.place.region}
          title={name}
          sub={
            sites === dunes
              ? "Starter Patrol"
              : name === "Mos Eisley"
                ? "Hub"
                : null
          }
          locked={requirement(h, planet, i)}
          action={() => {
            R(i);
            requestAnimationFrame(() =>
              document.getElementById("sites")?.scrollIntoView(),
            );
          }}
        />
      ))}
      <h3 id="sites">{r.name}</h3>
      {r.sites.map((name, site) => {
        const place = { planet, region, site };
        const locked = requirement(h, planet, region, site);
        return (
          <Line
            key={name}
            current={address(place) === address(h.place)}
            title={name}
            sub={
              planet || region
                ? "Threat Lv " +
                  threat(place) +
                  (planet >= 5 ? " · " + clearText(h, place) : "")
                : undefined
            }
            locked={locked}
            value={
              !locked && remaining(h, place) > 0 ? (
                <BookOpen aria-label="Scans available" size={20} />
              ) : null
            }
            action={() => {
              if (address(place) !== address(h.place)) {
                if (
                  h.enemy &&
                  !confirm(
                    "Abandon combat? You will flee, recover for " +
                      recovery(h) / 1000 +
                      " seconds before your next patrol and reset Heat.",
                  )
                )
                  return;
                if (!travel(place)) return;
              }
              go(planet || region ? "Patrol" : "Home");
            }}
          />
        );
      })}
    </div>
  );
}
