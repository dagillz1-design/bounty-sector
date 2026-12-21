import { useState, useRef } from "react";
import { ChevronRight, Users, Copy, Download, Trash2 } from "lucide-react";
import { backup, parseBackup, replaceSave } from "./backup";
import { useAccount } from "./store";
export function Settings({ go }: { go: (s: string) => void }) {
  const heroes = useAccount((s) => s.heroes);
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
    const text = backup();
    choose("Export");
    edit(text);
    try {
      await navigator.clipboard.writeText(text);
      say("Copied all heroes to the clipboard.");
    } catch {
      area.current?.select();
      say("Select and copy the JSON below.");
    }
  }
  function apply() {
    try {
      const state =
        mode === "Reset" ? { heroes: [], active: null } : parseBackup(json);
      replaceSave(state);
      go(state.active ? "Home" : "Create Character");
    } catch (e) {
      say(
        e instanceof DOMException
          ? "Storage unavailable or full."
          : "Invalid save. Paste a complete Phase 5 or 6 export. Your heroes are unchanged.",
      );
    }
  }
  return (
    <section className="market">
      <p>Auto-save · {heroes.length} heroes on this browser</p>
      <button className="row" onClick={() => go("Menu")}>
        <Users />
        Switch Hero
        <ChevronRight className="ml-auto" />
      </button>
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
          {mode !== "Reset" && (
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
                  ? "Delete all heroes and progress on this browser?"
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
