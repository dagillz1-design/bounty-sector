import type { Hero } from "./hero";
import { migrate, type Save } from "./backup";
import { traits, type Gear } from "./loot";

// The Phase 6 tab can keep writing its original key until it reloads.
const key = "syndicate-account-v7",
  legacy = "syndicate-account",
  previous = key + "-previous",
  prefix = key + "-mail-";
const empty: Save = { active: null, heroes: [] };
let current: string | null = null;
let owner = false;
let corrupt = false;
let legacyRaw: string | null = null;
export const fullMessage =
  "Save failed. Action cancelled. Free browser space or export your save in Settings.";
export const staleMessage =
  "Another tab has this game open. Close it and refresh here to play.";
const refs = new WeakMap<Gear[], string[]>();
// Mail is immutable between delivery changes. Reference compact pages in both
// snapshots, keeping the per-hit write independent of the number of items.
function pack(g: Gear) {
  const {
    perks,
    id,
    name,
    slot,
    tier,
    value,
    rating,
    locked,
    training,
    mod,
    set,
    plus,
  } = g;
  return [
    id,
    name,
    slot,
    tier,
    value,
    rating,
    locked,
    training,
    mod,
    perks
      .map(([t, v]) => String.fromCharCode(256 + traits.indexOf(t) * 101 + v))
      .join(""),
    set,
    plus,
  ];
}
function unpack([
  id,
  name,
  slot,
  tier,
  value,
  rating,
  locked,
  training,
  mod,
  codes,
  set,
  plus,
]: ReturnType<typeof pack>) {
  return {
    id,
    name,
    slot,
    tier,
    value,
    rating: rating ?? undefined,
    locked,
    equipped: false,
    training: training ?? undefined,
    mod: mod ?? undefined,
    set: set ?? undefined,
    plus: plus ?? undefined,
    perks: Array.from(String(codes), (c) => {
      const v = c.charCodeAt(0) - 256;
      return [traits[Math.floor(v / 101)], v % 101];
    }),
  };
}
function read(text: string) {
  const raw = JSON.parse(text);
  const pages: string[][] = raw.pages ?? [];
  for (const [i, ids] of pages.entries()) {
    if (!ids.length) continue;
    raw.state.heroes[i].mail = ids.flatMap((id) => {
      if (typeof id !== "string" || !id.startsWith(prefix))
        throw Error("Invalid mail");
      const block = localStorage.getItem(id);
      if (!block) throw Error("Missing mail");
      return JSON.parse(block).map(unpack);
    });
  }
  const result = migrate(raw);
  result.heroes.forEach((h, i) => {
    if (pages[i]?.length) refs.set(h.mail, pages[i]);
  });
  return result;
}
function encode({ heroes, active, profile }: Save, created: string[]) {
  const pages: string[][] = [];
  const roster = heroes.map((h) => {
    if (h.mail.length > 50000) throw Error("Mailbox capacity exceeded");
    if (h.mail.length <= 100) {
      pages.push([]);
      return h;
    }
    let ids = refs.get(h.mail);
    if (!ids) {
      ids = [];
      for (let i = 0; i < h.mail.length; i += 200) {
        const id = prefix + crypto.randomUUID();
        localStorage.setItem(
          id,
          JSON.stringify(h.mail.slice(i, i + 200).map(pack)),
        );
        created.push(id);
        ids.push(id);
      }
    }
    pages.push(ids);
    return { ...h, mail: [] };
  });
  return {
    text: JSON.stringify({
      version: 7,
      state: { heroes: roster, active, profile },
      pages,
    }),
    pages,
  };
}
function collect(old: string | null, keep: string[][]) {
  if (!old) return;
  const used = new Set(keep.flat());
  for (const id of JSON.parse(old).pages?.flat() ?? [])
    if (typeof id === "string" && id.startsWith(prefix) && !used.has(id))
      localStorage.removeItem(id);
}
export function recovered() {
  const text = localStorage.getItem(previous);
  if (!text) throw Error("No backup");
  return read(text);
}
export function hasBackup() {
  try {
    return !!localStorage.getItem(previous);
  } catch {
    return false;
  }
}
export function rawSave() {
  return current ?? legacyRaw ?? "";
}
export function changed() {
  try {
    return (
      localStorage.getItem(key) !== current ||
      (current === null && localStorage.getItem(legacy) !== legacyRaw)
    );
  } catch {
    return false;
  }
}
export function load() {
  corrupt = false;
  try {
    current = localStorage.getItem(key);
    legacyRaw = current === null ? localStorage.getItem(legacy) : null;
    const text = rawSave();
    if (current === null && legacyRaw === null && !hasBackup())
      return { save: empty, blocked: false };
    return { save: read(text), blocked: false };
  } catch {
    corrupt = true;
    return { save: empty, blocked: true };
  }
}
export function write(save: Save, replace = false, reset = false) {
  if (!owner) return staleMessage;
  if (corrupt && !replace) return "Save damaged. Open recovery before playing.";
  const created: string[] = [];
  try {
    if (
      localStorage.getItem(key) !== current ||
      (current === null && localStorage.getItem(legacy) !== legacyRaw)
    )
      return "Save changed in another tab. Refresh to load it.";
    const old = localStorage.getItem(previous);
    if (save.heroes.some((h) => h.mail.length > 50000))
      return "Mailbox full. Claim deliveries before adding more gear.";
    const { text, pages } = encode(save, created);
    const backup = corrupt ? old : (current ?? text);
    if (backup !== old && backup !== null)
      localStorage.setItem(previous, backup);
    try {
      localStorage.setItem(key, text);
    } catch (err) {
      if (old === null) localStorage.removeItem(previous);
      else localStorage.setItem(previous, old);
      throw err;
    }
    current = text;
    corrupt = false;
    save.heroes.forEach((h, i) => {
      if (pages[i].length) refs.set(h.mail, pages[i]);
    });
    try {
      if (reset) {
        localStorage.removeItem(previous);
        localStorage.removeItem(legacy);
        for (const k of Object.keys(localStorage))
          if (k.startsWith(prefix)) localStorage.removeItem(k);
      } else if (legacyRaw !== null) localStorage.removeItem(legacy);
      legacyRaw = null;
      if (old !== backup || reset)
        collect(old, [
          ...pages,
          ...(!reset && backup ? (JSON.parse(backup).pages ?? []) : []),
        ]);
    } catch {
      /* An orphaned page is preferable to losing a committed save. */
    }
    return "";
  } catch {
    for (const id of created)
      try {
        localStorage.removeItem(id);
      } catch {}
    return fullMessage;
  }
}
export function acquire(callback: () => void) {
  const take = () => {
    owner = true;
    callback();
  };
  if (!navigator.locks) {
    take();
    return;
  }
  void navigator.locks.request(key, async () => {
    take();
    await new Promise<void>((done) =>
      window.addEventListener(
        "pagehide",
        () => {
          owner = false;
          done();
        },
        { once: true },
      ),
    );
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
}
export function needsMigration() {
  return (
    !corrupt &&
    (legacyRaw !== null ||
      !!(
        current &&
        JSON.parse(current).state.heroes.some(
          (h: Hero) => !h.balance || !h.elites || !h.pacing,
        )
      ))
  );
}
