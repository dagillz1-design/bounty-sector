import { feedback } from "./soundEngine";
import type { Impact } from "./combat";
import type { Transaction } from "./economy";
import { combat, specs, maxHP, record, type Spec, type Action } from "./combat";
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
export { roles, species, type Hero, type Draft } from "./hero";

import { claim } from "./syndicates";
interface Account extends Save {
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
}
const boot = load();
export const useAccount = create<Account>()((set, get) => {
  const commit = (save: Save, replace = false, reset = false) => {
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
    });
    if (saved) feedback(old, next, impact?.());
    return saved;
  };
  return {
    ...boot.save,
    blocked: boot.blocked,
    claimBadge: (i) => {
      const { heroes, active } = get();
      if (!active) return false;
      const updated = claim(heroes, active, i);
      return !!updated && commit({ heroes: updated, active });
    },
    warning: staleMessage,
    replace: (save, reset) => commit(save, true, reset),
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
        const moved = h.enemy ? combat(h, "flee") : h;
        return record(
          {
            ...moved,
            heat: 0,
            place,
            visited: [...new Set([...h.visited, address(place)])],
          },
          "Arrived • " + address(place),
        );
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
  const { save, blocked } = boot;
  const warning = needsMigration() ? write(save) : "";
  useAccount.setState({ ...save, blocked, warning });
});
window.addEventListener("storage", (e) => {
  if (e.key === "syndicate-account-v7" || e.key === null)
    useAccount.setState({ warning: staleMessage });
});
