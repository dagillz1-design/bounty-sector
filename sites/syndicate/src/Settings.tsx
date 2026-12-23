import { configure, enabled } from "./soundEngine";
import { IntroSettings } from "./OpeningCrawl";
import { useState, useRef } from "react";
import { ChevronRight, Users, Copy, Download, Trash2 } from "lucide-react";
import { parseBackup } from "./backup";
import { hasBackup, recovered, rawSave } from "./storage";
import { useAccount } from "./store";
import { version } from "./patchLogs";
function FeedbackSettings() {
  const [prefs, set] = useState(() => ({
    sound: enabled("sound"),
    haptics: enabled("haptics"),
  }));
  const [failed, error] = useState(false);
  return (
    <>
      {(["sound", "haptics"] as const).map((k) => (
        <label className="row" key={k}>
          <span>
            {k === "sound" ? "Sound" : "Haptic Feedback"}
            <small>
              {k === "sound"
                ? "Menus, combat, loot and level-ups"
                : typeof navigator.vibrate === "function"
                  ? "Vibrate on critical hits and kills"
                  : "Vibration unavailable in this browser"}
            </small>
          </span>
          <input
            className="ml-auto size-5"
            type="checkbox"
            aria-label={k === "sound" ? "Sound" : "Haptic Feedback"}
            checked={prefs[k]}
            disabled={k === "haptics" && !navigator.vibrate}
            onChange={() => {
              try {
                configure(k, !prefs[k]);
                set({ ...prefs, [k]: !prefs[k] });
                error(false);
              } catch {
                error(true);
              }
            }}
          />
        </label>
      ))}
      {failed && <p role="alert">Unable to save feedback preferences.</p>}
    </>
  );
}
export function Settings({
  go,
  replay,
}: {
  replay?: () => void;
  go: (s: string) => void;
}) {
  const { heroes, active, profile, blocked, replace } = useAccount();
  const [mode, set] = useState(""),
    [json, edit] = useState(""),
    [note, say] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  function choose(m: string) {
    set(m);
    edit("");
    say("");
  }
  async function copy() {
    const text = blocked
      ? rawSave()
      : JSON.stringify({ version: 7, state: { heroes, active, profile } });
    choose("Export");
    edit(text);
    try {
      await navigator.clipboard.writeText(text);
      say(
        blocked
          ? "Copied raw save data."
          : "Copied all heroes to the clipboard.",
      );
    } catch {
      area.current?.select();
      say("Select and copy the JSON below.");
    }
  }
  function apply() {
    try {
      const state =
        mode === "Reset"
          ? { heroes: [], active: null }
          : mode === "Restore"
            ? recovered()
            : parseBackup(json);
      if (!replace(state, mode === "Reset")) return;
      go(state.active ? "Home" : "Create Character");
    } catch (e) {
      say(
        e instanceof DOMException
          ? "Storage unavailable or full."
          : "Invalid save. Paste a complete Phase 5, 6, 6.5 or 7 export. Your heroes are unchanged.",
      );
    }
  }
  return (
    <section className="market">
      {blocked ? (
        <p role="alert">
          Save unreadable or incompatible. Play paused to protect your data.
          Export the raw save before restoring or importing.
        </p>
      ) : (
        <p>
          {version} · Auto-save · {heroes.length} heroes
        </p>
      )}
      {!blocked && <FeedbackSettings />}
      <small>UI sounds by JDSherbert · Sci Fi UI SFX Pack</small>
      {replay && <IntroSettings replay={replay} />}
      {hasBackup() && (
        <button className="row" onClick={() => choose("Restore")}>
          Restore previous save
        </button>
      )}
      {!blocked && (
        <button className="row" onClick={() => go("Switch Profile")}>
          <Users />
          Switch Hero
          <ChevronRight className="ml-auto" />
        </button>
      )}
      <button className="row" onClick={copy}>
        <Copy />
        Export Save
      </button>
      <button className="row" onClick={() => choose("Import")}>
        <Download />
        Import Save
      </button>
      <button className="row text-red-300" onClick={() => choose("Reset")}>
        <Trash2 />
        Reset Save
      </button>
      {mode && (
        <div className="stock">
          {mode !== "Reset" && mode !== "Restore" && (
            <textarea
              className="save-text"
              aria-label="Save JSON"
              ref={area}
              readOnly={mode === "Export"}
              value={json}
              placeholder="Paste save JSON"
              onClick={() => mode === "Export" && area.current?.select()}
              onChange={(e) => {
                edit(e.target.value);
                say("");
              }}
            />
          )}
          {note && <p role="alert">{note}</p>}
          {mode !== "Export" && (
            <>
              <p>
                {mode === "Reset"
                  ? "Delete all heroes and local recovery copies?"
                  : "Replace all local heroes with this backup?"}{" "}
                This cannot be undone.
              </p>
              <button
                disabled={mode === "Import" && !json.trim()}
                onClick={apply}
              >
                Confirm {mode}
              </button>{" "}
            </>
          )}
          <button onClick={() => choose("")}>
            {mode === "Export" ? "Close" : "Cancel"}
          </button>
        </div>
      )}
    </section>
  );
}
