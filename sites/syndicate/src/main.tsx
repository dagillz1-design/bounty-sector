import { uiSound } from "./soundEngine";
import { OpeningCrawl, preference } from "./OpeningCrawl";
import { useCallback } from "react";
import { Settings } from "./Settings";
import { Board, Raid, Banner } from "./Events";
import { Market, pages } from "./Market";
import { nextGoal } from "./progression";
import { PrestigeBadge } from "./Prestige";
import { Portrait, PortraitViewer } from "./Portrait";
import { Affiliations } from "./Affiliations";
import { names, title } from "./combat";
import { scenery, address } from "./world";
import { Patrol, Comms, Profile } from "./Patrol";
import { Hub, Locations } from "./Hub";
import { CommandDrawer, useEdgeSwipe } from "./CommandDrawer";
import { PlayerProfile, ProfileBar } from "./PlayerProfile";
import { HoloMail } from "./HoloMail";
import { CrewScreen } from "./CrewScreen";
import {
  CantinaBoard,
  FieldManual,
  MostWanted,
  PatchLogs,
  RimDatabase,
} from "./Reference";
import { unread } from "./profile";
import { LootToast } from "./components/Drops";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  ChevronLeft,
  RefreshCw,
  LogOut,
  ChevronRight,
  Check,
  Skull,
  House,
  MessagesSquare,
  ScanFace,
  Shield,
  UserRoundPlus,
} from "lucide-react";
import { roles, species, useAccount, type Draft } from "./store";
import { Helmet, colors } from "./Helmet";
import "@fontsource/rajdhani/latin-700.css";
import "@fontsource/roboto/latin-400.css";
import "@fontsource/roboto/latin-700.css";
import "./style.css";

const bonuses = [
  "Attack and bonus Nav-Data (LP)*",
  "HP and Defense",
  "XP and Credits",
];
const requested = new URL(location.href);
const openCodex =
  requested.searchParams.has("codex") ||
  requested.pathname === "/portraits.html";
if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
  // Switch to a newly installed offline bundle without waiting for another visit.
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => location.reload(),
    { once: true },
  );
  navigator.serviceWorker
    .getRegistration()
    .then((reg) => reg?.update())
    .catch(() => {
      // Offline play continues on the installed version.
    });
}
if (openCodex) {
  requested.pathname = "/";
  requested.searchParams.delete("codex");
  history.replaceState(null, "", requested);
}
// Page names double as routes. These read better with another heading.
const headings: Record<string, string> = {
  Hero: "My Mercenary",
  "My Inventory": "Cargo Hold",
  "Patch Logs": "About / Patch Logs",
};
function App() {
  const {
    heroes,
    active,
    profile,
    recruit,
    select,
    warning,
    blocked,
    refresh,
    drops,
  } = useAccount();
  const mail = unread(profile);
  const hero = heroes.find((h) => h.id === active);
  const next = nextGoal(hero ?? { level: 1, xp: 0, rimRank: 0, rimXp: 0 });
  const [intro, showIntro] = useState(() => !openCodex && preference());
  const finish = useCallback(() => showIntro(false), []);
  const [drawer, open] = useState(false);
  const [menu, showMenu] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  useEdgeSwipe(shell, menu, showMenu);
  // Catches a new day or a finished World Boss while the game stays open.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  const [page, set] = useState(
    openCodex
      ? "Dossiers"
      : !intro && hero?.enemy
        ? "Patrol"
        : hero
          ? "Home"
          : "Create Character",
  );
  const [draft, update] = useState<Draft>({
    role: roles[0],
    species: species[0],
    marked: false,
  });
  const creating = page === "Create Character";
  const back = page !== "Home" && !(creating && !hero);
  const [trail, remember] = useState<string[]>([]);
  const navigate = (target: string) => {
    if (target === page) return;
    if (target === "Sector scan") uiSound("scan");
    if (target === "My Inventory") uiSound("gear");
    remember(
      target === "Home" || target === "Create Character"
        ? []
        : target === "Patrol" && page === "Change Location"
          ? ["Home"]
          : trail.includes(target)
            ? trail.slice(0, trail.indexOf(target))
            : [...trail, page],
    );
    // Patrol lists what the last fight dropped, not earlier shop deliveries.
    if (target === "Patrol")
      useAccount.setState({ drops: { gear: [], boxes: [] } });
    set(target);
  };
  const previous = () => {
    uiSound("back");
    set(trail.at(-1) ?? (hero ? "Home" : "Create Character"));
    remember(trail.slice(0, -1));
  };
  if (blocked)
    return (
      <main className="shell mx-auto max-w-[480px] overflow-y-auto">
        <h1>Save recovery</h1>
        {warning && <p>{warning}</p>}
        <Settings go={() => location.reload()} />
      </main>
    );
  return (
    <>
      {" "}
      {intro && <OpeningCrawl finish={finish} />}
      <div
        ref={shell}
        inert={intro}
        onClick={(e) => {
          const button = (e.target as Element).closest("button, summary");
          if (!button || button.closest(".controls, [data-quiet], :disabled"))
            return;
          uiSound("tap");
        }}
        className="shell relative mx-auto flex flex-col max-w-[480px]"
      >
        {page === "My Profile" ? (
          <ProfileBar back={previous} go={navigate} />
        ) : (
          <header className="flex items-center justify-between">
            <button
              className="menu-button"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => showMenu(true)}
            >
              <Menu />
              {mail > 0 && <b aria-label={mail + " unread Holo-Mail"} />}
            </button>
            {back && (
              <button aria-label="Back" onClick={previous}>
                <ChevronLeft />
              </button>
            )}
            {page === "Patrol" && hero ? (
              <strong className="grow text-center">
                {hero.enemy
                  ? title(hero.enemy)
                  : "Patrolling " + address(hero.place).split(" : ").pop()}
              </strong>
            ) : (
              <div className="brand flex items-center">
                <img src="/bounty-sector.svg" width="36" height="36" alt="" />
                Star Wars: <span>Bounty Sector</span>
              </div>
            )}
            <button aria-label="Refresh" onClick={() => location.reload()}>
              <RefreshCw size={21} />
            </button>
          </header>
        )}
        {warning && (
          <div className="save-warning" role="alert">
            {warning} <button onClick={() => location.reload()}>Refresh</button>
          </div>
        )}
        <main
          data-scene={
            creating || page === "Switch Profile" || page === "Hero"
              ? "city"
              : page === "Change Location"
                ? "refinery"
                : scenery(hero?.place)
          }
          key={page}
          className="flex-1 overflow-y-auto"
        >
          {!["Patrol", "Home", "My Profile"].includes(page) && (
            <h1>{headings[page] ?? page}</h1>
          )}
          {hero && page === "Patrol" && !hero.enemy && (
            <Banner h={hero} go={navigate} />
          )}
          {!hero && page === "Dossiers" ? (
            <section className="market">
              <p>16 portraits · Tap a dossier to inspect</p>
              {names.map((name) => (
                <PortraitViewer key={name} name={name} level={0} />
              ))}
              <button
                className="row"
                onClick={() => navigate("Create Character")}
              >
                Create Character <ChevronRight />
              </button>
            </section>
          ) : page === "My Profile" ? (
            <PlayerProfile go={navigate} />
          ) : page === "Holo-Mail" ? (
            <HoloMail />
          ) : page === "My Crew" ? (
            <CrewScreen />
          ) : page === "Most Wanted" ? (
            <MostWanted />
          ) : page === "Cantina Board" ? (
            <CantinaBoard h={hero} go={navigate} />
          ) : page === "Field Manual" ? (
            <FieldManual />
          ) : page === "Rim Database" ? (
            <RimDatabase h={hero} />
          ) : page === "Patch Logs" ? (
            <PatchLogs />
          ) : page === "Settings" ? (
            <Settings
              go={navigate}
              replay={() => {
                navigate(hero ? "Home" : "Create Character");
                showIntro(true);
              }}
            />
          ) : hero && (page === "Syndicates" || page === "Triumphs") ? (
            <Affiliations h={hero} triumphs={page === "Triumphs"} />
          ) : hero && page === "World Boss" ? (
            <Raid h={hero} go={navigate} />
          ) : hero && page === "Bounty Board" ? (
            <Board h={hero} />
          ) : hero && page === "Patrol" ? (
            <Patrol h={hero} go={navigate} />
          ) : hero && page === "Hero" ? (
            <Profile h={hero} go={navigate} />
          ) : hero && page === "Home" ? (
            <Hub hero={hero} go={navigate} />
          ) : hero && page === "Change Location" ? (
            <Locations hero={hero} go={navigate} />
          ) : hero && pages.includes(page) ? (
            <Market h={hero} page={page} go={navigate} />
          ) : creating ? (
            <>
              {!hero && (
                <button className="row" onClick={() => navigate("Dossiers")}>
                  <span className="flex gap-1 h-9">
                    {[
                      "Tusken Raider",
                      "Imperial Scout",
                      "Rival Guild Hunter",
                    ].map((name) => (
                      <span className="w-7" key={name}>
                        <Portrait name={name} />
                      </span>
                    ))}
                  </span>
                  Enemy Dossiers <ChevronRight />
                </button>
              )}
              <section className="intro">
                <div className="grid grid-cols-3 gap-3">
                  {roles.map((role, i) => (
                    <button
                      key={role}
                      style={{ "--accent": colors[i] } as CSSProperties}
                      className="card flex flex-col items-center"
                      aria-pressed={draft.role === role}
                      onClick={() => update({ ...draft, role })}
                    >
                      <div className="art">
                        <Helmet i={i} />
                        {draft.role === role && (
                          <Check size={16} strokeWidth={4} />
                        )}
                      </div>
                      <strong>{role}</strong>
                      <span>
                        <b>+5%</b> more {bonuses[i]}
                      </span>
                    </button>
                  ))}
                </div>
                <p>
                  <b className="text-teal-300">*</b> Nav-Data (LP) unlocks new
                  locations. Subclasses unlock at Level 5. Species is cosmetic.
                </p>
              </section>
              <h2>Select your options below</h2>
              <div className="options">
                {(["role", "species"] as const).map((k) => (
                  <label key={k} className="row">
                    {k === "role" ? <Shield /> : <ScanFace />}
                    {k === "role" ? "Class" : "Species"}
                    <select
                      aria-label={k === "role" ? "Class" : "Species"}
                      value={draft[k]}
                      onChange={(e) =>
                        update({ ...draft, [k]: e.target.value })
                      }
                    >
                      {(k === "role" ? roles : species).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <ChevronRight />
                  </label>
                ))}
                <button
                  className="row"
                  role="switch"
                  aria-checked={draft.marked}
                  onClick={() => update({ ...draft, marked: !draft.marked })}
                >
                  <Skull color="#ff794e" />
                  <div>
                    Death Mark <em>(Hard Mode)</em>
                    <small>Enemies hit 3× harder, double renown</small>
                  </div>
                  <i />
                </button>
              </div>
              <button
                className="create"
                onClick={() => {
                  if (!recruit(draft)) return;
                  navigate("Home");
                }}
              >
                <UserRoundPlus size={20} />
                Create Hero
              </button>
            </>
          ) : (
            <>
              <h2>Hero roster</h2>
              {heroes.map((h) => (
                <button
                  key={h.id}
                  className="row"
                  onClick={() => {
                    if (!select(h.id)) return;
                    navigate("Home");
                  }}
                >
                  #{h.id}{" "}
                  <div>
                    {h.species} {h.role}
                    <small>
                      Level {h.level} <PrestigeBadge h={h} /> ·{" "}
                      {h.marked ? "Death Mark" : "Standard"}
                    </small>
                  </div>
                  {h.id === active && (
                    <Check className="ml-auto text-green-400" />
                  )}
                </button>
              ))}
              <button
                className="create"
                onClick={() => navigate("Create Character")}
              >
                Create Character
              </button>
              <button
                data-quiet
                className="row mt-6"
                onClick={() => {
                  navigate(hero ? "Home" : "Create Character");
                  showIntro(true);
                }}
              >
                <LogOut />
                <span>
                  Sign out to title
                  <small>Your heroes stay saved on this device.</small>
                </span>
              </button>
            </>
          )}
        </main>
        <LootToast
          drops={drops}
          quiet={page === "Patrol" || page === "The Slicer"}
        />
        <footer className="flex items-center gap-2">
          <span className="mr-auto">
            XP to {next.short}: {next.left.toLocaleString("en-US")}
          </span>
          <button onClick={() => navigate(hero ? "Home" : "Create Character")}>
            <House />
            Home
          </button>
          <button
            onClick={() => {
              uiSound("comms");
              open(true);
            }}
          >
            <MessagesSquare />
            Comms
          </button>
        </footer>
        <CommandDrawer
          open={menu}
          close={() => showMenu(false)}
          go={navigate}
          page={page}
          unread={mail}
          hasHero={!!hero}
        />
        {drawer && <Comms h={hero} close={() => open(false)} />}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
