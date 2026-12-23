// Loads the production rules. SRC can point at another revision's src folder.
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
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
const root = pathToFileURL(
  resolve(process.env.SRC ?? import.meta.dirname + "/../sites/syndicate/src") +
    "/",
).href;
const files =
  "hero combat syndicates world endgame economy backup loot workbench progression shipyard wallet cosmetics".split(
    " ",
  );
const modules = {};
for (const f of files)
  modules[f] = await import(root + f + ".ts").catch((e) => {
    // Added in Phase 10B and 10C. Earlier revisions lack them.
    if (!["progression", "shipyard", "wallet", "cosmetics"].includes(f))
      throw e;
    return {};
  });
export default modules;
export function seeded(seed) {
  let x = seed * 7919 + 173;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
