import { feedback } from "./soundEngine";
import type { Impact } from "./combat";
import type { Transaction } from "./economy";
import { gains, type Gains } from "./loot";
import {
  combat,
  relocate,
  specs,
  maxHP,
  record,
  type Spec,
  type Action,
} from "./combat";
import { create } from "zustand";
import { address, requirement, type Place } from "./world";
import { initial, type Hero, type Draft } from "./hero";
import {
  changed,
  acquire,
  load,
  needsMigration,
  staleMessage,
  write,
} from "./storage";
import type { Save } from "./backup";
import {
  afterAction,
  calendarDay,
  callsignLimit,
  claimable,
  claimMessage,
  enlist,
  rewardText,
  sync,
  type Account as Profile,
} from "./profile";
import { cleanDraft, enlistCrew, type CrewDraft } from "./crew";
export { roles, species, type Hero, type Draft } from "./hero";

import { claim } from "./syndicates";
interface Account extends Save {
  profile: Profile;
  // Daily check-in and World Boss summaries. Safe to call at any time.
  refresh: () => void;
  rename: (callsign: string) => boolean;
  readMail: (id: number) => void;
  claimMail: (id?: number) => string;
  discardMail: (id: number) => boolean;
  setCrew: (draft: CrewDraft | null) => boolean;
  claimBadge: (i: number) => boolean;
  fight: (action: Action) => Impact | undefined;
  specialize: (spec: Spec) => void;
  travel: (place: Place) => boolean;
  transact: (fn: Transaction) => boolean;
  recruit: (draft: Draft) => boolean;
  select: (id: number) => boolean;
  replace: (save: Save, reset?: boolean) => boolean;
  warning: string;
  blocked: boolean;
  // New gear and sealed boxes from the last action. Never saved.
  drops: Gains;
}
const boot = load();
// Nothing here is written until this tab holds the save lock.
const prepare = (save: Save, fallback?: Profile) => {
  const now = Date.now();
  const profile = sync(
    save.profile ?? fallback ?? enlist(save.heroes, now),
    save.heroes,
    now,
  );
  return { ...save, profile, heroes: enlistCrew(save.heroes, profile.crew) };
};
const start = boot.blocked
  ? { ...boot.save, profile: enlist([], Date.now()) }
  : prepare(boot.save);
let ready = false;
export const useAccount = create<Account>()((set, get) => {
  const commit = (next: Save, replace = false, reset = false) => {
    const profile = next.profile ?? get().profile;
    const save = {
      active: next.active,
      heroes: enlistCrew(next.heroes, profile.crew),
      profile,
    };
    const warning = write(save, replace, reset);
    if (warning) {
      set({ warning });
      return false;
    }
    set({ ...save, blocked: false, warning: "" });
    return true;
  };
  const change = (fn: (h: Hero) => Hero, impact?: () => Impact | undefined) => {
    const { heroes, active } = get(),
      old = heroes.find((h) => h.id === active);
    if (!old) return false;
    const next = fn(old);
    if (next === old) return false;
    const saved = commit({
      active,
      heroes: heroes.map((h) => (h === old ? next : h)),
      profile: afterAction(get().profile, old, next, Date.now()),
    });
    if (saved) {
      set({ drops: gains(old, next) });
      feedback(old, next, impact?.());
    }
    return saved;
  };
  return {
    ...start,
    blocked: boot.blocked,
    drops: { gear: [], boxes: [] },
    refresh: () => {
      const { heroes, active, profile, blocked } = get();
      if (!ready || blocked) return;
      const next = sync(profile, heroes, Date.now());
      if (next !== profile) commit({ heroes, active, profile: next });
    },
    rename: (callsign) => {
      const { heroes, active, profile } = get(),
        name = callsign.trim().replace(/\s+/g, " ").slice(0, callsignLimit);
      return (
        !!name &&
        commit({ heroes, active, profile: { ...profile, callsign: name } })
      );
    },
    readMail: (id) => {
      const { heroes, active, profile } = get();
      if (!profile.holoMail.some((m) => m.id === id && !m.read)) return;
      const holoMail = profile.holoMail.map((m) =>
        m.id === id ? { ...m, read: true } : m,
      );
      commit({ heroes, active, profile: { ...profile, holoMail } });
    },
    // Without an id, claims every attachment in one save.
    claimMail: (id) => {
      const { heroes, active, profile } = get(),
        old = heroes.find((h) => h.id === active);
      if (!old) return "";
      const wanted = profile.holoMail.filter(
        (m) => claimable(m) && (id === undefined || m.id === id),
      );
      let hero = old,
        next = profile;
      const paid = { credits: 0, beskar: 0 };
      for (const m of wanted) {
        const result = claimMessage(next, hero, m.id);
        if (!result) continue;
        hero = result.hero;
        next = result.account;
        paid.credits += m.credits;
        paid.beskar += m.beskar;
      }
      if (next === profile) return "";
      const text = "Holo-Mail claimed • " + rewardText(paid);
      hero = record(hero, text);
      return commit({
        active,
        profile: next,
        heroes: heroes.map((h) => (h === old ? hero : h)),
      })
        ? text
        : "";
    },
    discardMail: (id) => {
      const { heroes, active, profile } = get(),
        m = profile.holoMail.find((x) => x.id === id);
      if (!m || claimable(m)) return false;
      const holoMail = profile.holoMail.filter((x) => x !== m);
      return commit({ heroes, active, profile: { ...profile, holoMail } });
    },
    setCrew: (draft) => {
      const { heroes, active, profile } = get(),
        clean = draft && cleanDraft(draft);
      if (draft && !clean) return false;
      const crew = clean && {
        ...clean,
        founded: profile.crew?.founded ?? calendarDay(Date.now()),
      };
      return commit({ heroes, active, profile: { ...profile, crew } });
    },
    claimBadge: (i) => {
      const { heroes, active } = get();
      if (!active) return false;
      const updated = claim(heroes, active, i);
      return !!updated && commit({ heroes: updated, active });
    },
    warning: staleMessage,
    // Backups from before profiles keep the current one.
    replace: (save, reset) =>
      commit(prepare(save, reset ? undefined : get().profile), true, reset),
    fight: (a) => {
      let hit: Impact | undefined;
      const ok = change(
        (h) =>
          combat(h, a, Date.now(), Math.random, (result) => {
            hit = result;
          }),
        () => hit,
      );
      return ok ? hit : undefined;
    },
    specialize: (spec) =>
      change((h) =>
        h.level >= 5 && h.spec !== spec && specs[h.role].some((s) => s === spec)
          ? record({ ...h, spec, burst: 0 }, "Subclass • " + spec)
          : h,
      ),
    travel: (place) =>
      change((h) => {
        if (requirement(h, place.planet, place.region, place.site)) return h;
        if (address(h.place) === address(place)) return h;
        return relocate(h, place);
      }),
    transact: (fn) =>
      change((h) => {
        // Delivery operations replace the array. No transaction edits a mailed item.
        const next = {
          ...structuredClone({ ...h, mail: undefined }),
          mail: h.mail,
        };
        const message = fn(next);
        if (!message) return h;
        next.hp = Math.min(next.hp, maxHP(next));
        return record(next, message);
      }),
    recruit: (draft) => {
      const { heroes } = get(),
        id = heroes.length + 1;
      return commit({
        active: id,
        heroes: [
          ...heroes,
          {
            ...initial(draft.role),
            ...draft,
            badges: heroes[0]?.badges ?? [],
            id,
            level: 1,
            xp: 0,
          },
        ],
      });
    },
    select: (id) =>
      get().heroes.some((h) => h.id === id) &&
      commit({ heroes: get().heroes, active: id }),
  };
});
acquire(() => {
  // A tab waiting for the write lock may still have another hero's
  // inventory open. Discard that UI and its pending selections on takeover.
  if (changed()) {
    location.reload();
    return;
  }
  ready = true;
  const { blocked } = boot;
  const dirty =
    needsMigration() ||
    start.profile !== boot.save.profile ||
    start.heroes !== boot.save.heroes;
  let warning = !blocked && dirty ? write(start) : "";
  // Before the first hero there is no progress to warn about.
  if (!start.heroes.length) warning = "";
  useAccount.setState({ ...start, blocked, warning });
});
window.addEventListener("storage", (e) => {
  if (e.key === "syndicate-account-v7" || e.key === null)
    useAccount.setState({ warning: staleMessage });
});
