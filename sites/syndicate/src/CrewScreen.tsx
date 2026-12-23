import { useEffect, useState } from "react";
import { Check, Lock } from "lucide-react";
import { backend, type CrewState } from "./GameBackendService";
import { crewPerks } from "./crew";
import "./profile.css";

const blank = { name: "", tag: "", motto: "" };
export function CrewScreen() {
  const [state, set] = useState<CrewState | null | undefined>();
  const [draft, edit] = useState(blank);
  const [editing, open] = useState(false);
  const [leaving, leave] = useState(false);
  const [error, say] = useState("");
  const failed = (e: unknown) =>
    say(e instanceof Error ? e.message : "Crew unavailable. Try again.");
  useEffect(() => {
    let live = true;
    backend.crew().then((c) => live && set(c), failed);
    return () => {
      live = false;
    };
  }, []);
  if (state === undefined) return <p>{error || "Contacting your crew…"}</p>;
  if (!state || editing)
    return (
      <form
        className="crew-form"
        onSubmit={(e) => {
          e.preventDefault();
          say("");
          backend.saveCrew(draft).then((c) => {
            set(c);
            open(false);
          }, failed);
        }}
      >
        <p>
          {state
            ? "Update your crew."
            : "Found a crew for every hero on your roster. It is saved on this device until online crews open."}
        </p>
        <label>
          Crew name
          <input
            required
            minLength={2}
            maxLength={24}
            placeholder="Dune Sea Irregulars"
            value={draft.name}
            onChange={(e) => edit({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Tag · 2 to 4 letters or numbers
          <input
            required
            minLength={2}
            maxLength={4}
            autoCapitalize="characters"
            placeholder="DSI"
            value={draft.tag}
            onChange={(e) =>
              edit({
                ...draft,
                tag: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
              })
            }
          />
        </label>
        <label>
          Motto
          <input
            maxLength={80}
            placeholder="Paid in full, or not at all."
            value={draft.motto}
            onChange={(e) => edit({ ...draft, motto: e.target.value })}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="create">{state ? "Save crew" : "Found crew"}</button>
        {state && (
          <button type="button" className="quiet" onClick={() => open(false)}>
            Cancel
          </button>
        )}
      </form>
    );
  const { crew, rank, kills, members } = state;
  return (
    <div className="profile">
      <section className="tile banner">
        <span className="eyebrow">Underworld Crew</span>
        <strong>
          <span className="amber">[{crew.tag}]</span> {crew.name}
        </strong>
        {crew.motto && <span>“{crew.motto}”</span>}
        <span>
          Rank {rank} · {kills.toLocaleString("en-US")} combined kills · Founded{" "}
          {crew.founded}
        </span>
      </section>
      <h3>Crew perks</h3>
      {crewPerks.map((perk, i) => (
        <div className="roster" key={perk.text}>
          {i < rank ? (
            <Check size={18} className="text-green-400" />
          ) : (
            <Lock size={18} />
          )}
          <span className="grow">
            {perk.text}
            <small>
              Rank {i + 1}
              {i < rank
                ? " · Active on every hero"
                : ` · ${kills.toLocaleString("en-US")} / ${perk.kills.toLocaleString("en-US")} kills`}
            </small>
          </span>
        </div>
      ))}
      <h3>Members</h3>
      {members.map((m) => (
        <div className="roster" key={m.id}>
          <span className="grow">
            {m.name}
            <small>{m.detail}</small>
          </span>
        </div>
      ))}
      <button
        className="create"
        onClick={() => {
          edit({ name: crew.name, tag: crew.tag, motto: crew.motto });
          say("");
          open(true);
        }}
      >
        Edit crew
      </button>
      <button
        className="quiet"
        onClick={() => {
          if (!leaving) return leave(true);
          backend.leaveCrew().then(() => {
            leave(false);
            edit(blank);
            set(null);
          }, failed);
        }}
      >
        {leaving ? "Tap again to disband. Perks end now." : "Disband crew"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
