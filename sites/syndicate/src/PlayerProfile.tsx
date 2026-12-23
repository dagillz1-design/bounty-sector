import { useState } from "react";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Mail,
  Pencil,
  Skull,
  Trophy,
} from "lucide-react";
import { brand } from "./brand";
import { crestOf, titleOf } from "./cosmetics";
import { event, progress } from "./endgame";
import { Helmet } from "./Helmet";
import { power } from "./loot";
import { PrestigeBadge } from "./Prestige";
import {
  callsignLimit,
  claimable,
  compact,
  lifetimeXP,
  openTriumphs,
  rewardText,
  unread,
} from "./profile";
import { roles, useAccount, type Hero } from "./store";
import { useClock } from "./Events";
import "./profile.css";

type Go = (page: string) => void;
function useAlerts() {
  const now = useClock();
  const { heroes, active, profile } = useAccount();
  const hero = heroes.find((h) => h.id === active);
  const mail = unread(profile);
  const streak = profile.holoMail.filter(
    (m) => m.kind === "streak" && claimable(m),
  );
  const triumphs = openTriumphs(heroes, now);
  const boss = hero && event(hero, now);
  return [
    mail > 0 && {
      icon: Mail,
      title: mail + " unread Holo-Mail",
      sub: profile.holoMail.find((m) => !m.read)!.subject,
      page: "Holo-Mail",
    },
    streak.length > 0 && {
      icon: Coins,
      title: "Daily Login Streak · day " + profile.streakDays,
      sub:
        rewardText({
          credits: streak.reduce((n, m) => n + m.credits, 0),
          beskar: streak.reduce((n, m) => n + m.beskar, 0),
        }) + " to claim",
      page: "Holo-Mail",
    },
    !!boss?.hp && {
      icon: Skull,
      title: boss.name + " is active",
      sub: `${boss.planet} · ${Math.ceil(boss.seconds / 60)} min left`,
      page: "World Boss",
    },
    triumphs.length > 0 && {
      icon: Trophy,
      title:
        triumphs.length +
        (triumphs.length === 1 ? " Triumph" : " Triumphs") +
        " to claim",
      sub: triumphs.map((t) => t.title).join(", "),
      page: "Triumphs",
    },
  ].filter((a) => !!a);
}
export function ProfileBar({ back, go }: { back: () => void; go: Go }) {
  const alerts = useAlerts();
  const [open, set] = useState(false);
  return (
    <>
      <header className="profile-bar flex items-center justify-between">
        <button className="profile-back" aria-label="Back" onClick={back}>
          <ChevronLeft /> Back
        </button>
        <strong>Mercenary Profile</strong>
        <button
          className="bell"
          aria-label={"Holo-Alerts, " + alerts.length}
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          <Bell size={21} fill={alerts.length ? "currentColor" : "none"} />
          {alerts.length > 0 && <b>{alerts.length}</b>}
        </button>
      </header>
      {open && (
        <div className="alerts-layer">
          <div className="alerts-shade" onClick={() => set(false)} />
          <section className="alerts" aria-label="Holo-Alerts">
            <h3>Holo-Alerts</h3>
            {alerts.map(({ icon: Icon, title, sub, page }) => (
              <button key={title} className="row" onClick={() => go(page)}>
                <Icon />
                <span className="grow">
                  {title}
                  <small>{sub}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {!alerts.length && <p>All quiet on the HoloNet.</p>}
          </section>
        </div>
      )}
    </>
  );
}
const role = (h: Hero) => `${h.species} ${h.role}`;
const classLine = (h: Hero) =>
  h.role + (h.level >= 5 ? " / " + h.spec : " / Subclass at Lv 5");
export function PlayerProfile({ go }: { go: Go }) {
  const { heroes, active, profile, rename, select } = useAccount();
  const hero = heroes.find((h) => h.id === active);
  const [draft, edit] = useState<string | null>(null);
  const sum = (fn: (h: Hero) => number) =>
    heroes.reduce((n, h) => n + fn(h), 0);
  const stats = [
    ["Total XP", compact(sum(lifetimeXP))],
    ["Battles", profile.totalBattles.toLocaleString("en-US")],
    ["Bounties / Kills", sum((h) => h.wins).toLocaleString("en-US")],
    ["Progress", hero ? progress(hero).percent : "0.00%"],
    ["Respect", profile.respectCount.toLocaleString("en-US")],
    ["Streak Days", profile.streakDays.toLocaleString("en-US")],
  ];
  const crest = hero && crestOf(hero);
  return (
    <div className="profile">
      <section className="identity">
        <button
          className="profile-emblem"
          aria-label="Change emblem"
          disabled={!hero}
          onClick={() => go("Limited Emblems")}
        >
          {crest ? (
            <span>{crest}</span>
          ) : (
            <img src={brand.emblem} width="52" height="52" alt="" />
          )}
        </button>
        <div className="grow">
          <span className="eyebrow">Player Profile</span>
          {draft === null ? (
            <div className="callsign">
              <strong>
                {profile.crew && <span>[{profile.crew.tag}] </span>}
                {profile.callsign}
              </strong>
              <button
                aria-label="Edit callsign"
                onClick={() => edit(profile.callsign)}
              >
                <Pencil size={15} />
              </button>
            </div>
          ) : (
            <form
              className="callsign"
              onSubmit={(e) => {
                e.preventDefault();
                if (rename(draft)) edit(null);
              }}
            >
              <input
                autoFocus
                aria-label="Callsign"
                maxLength={callsignLimit}
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
              <button aria-label="Save callsign" disabled={!draft.trim()}>
                <Check size={18} />
              </button>
            </form>
          )}
          <div className="subtitle">Cycle 1 Operative</div>
          <div className="pills">
            <span>Enlisted {profile.enlistedDate}</span>
            <span className="live">Active on HoloNet</span>
          </div>
        </div>
      </section>
      {hero ? (
        <button className="tile banner" onClick={() => go("Hero")}>
          <span className="eyebrow">Active Mercenary</span>
          <strong>
            {role(hero)} {hero.level >= 99 && <PrestigeBadge h={hero} />}
            {hero.marked && <DeathMark />}
          </strong>
          <span>{classLine(hero)}</span>
          <span>
            Lv {hero.level} / {power(hero).toLocaleString("en-US")} Power
            {titleOf(hero) && " / " + titleOf(hero)}
          </span>
        </button>
      ) : (
        <button className="create" onClick={() => go("Create Character")}>
          Create your first hero
        </button>
      )}
      <dl className="stat-grid">
        {stats.map(([label, value]) => (
          <div className="tile" key={label}>
            <dt className="eyebrow">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>Hero Roster</h3>
      {heroes.map((h) => (
        <button
          key={h.id}
          className="roster"
          aria-pressed={h.id === active}
          onClick={() => (h.id === active ? go("Hero") : select(h.id))}
        >
          <span className="face">
            <Helmet i={roles.indexOf(h.role)} />
          </span>
          <span className="grow">
            {role(h)} (Lv {h.level})
            <small>
              {h.marked ? "Death Mark" : "Standard"}
              {h.id === active && <b> · Active</b>}
            </small>
          </span>
          <span className="roster-power">
            {power(h).toLocaleString("en-US")} Power
          </span>
          <ChevronRight size={18} />
        </button>
      ))}
      {heroes.length > 1 && (
        <p>Tap a hero to make them active. Tap the active hero to inspect.</p>
      )}
    </div>
  );
}
const DeathMark = () => (
  <span className="death-mark">
    <Skull size={13} /> Death Mark
  </span>
);
