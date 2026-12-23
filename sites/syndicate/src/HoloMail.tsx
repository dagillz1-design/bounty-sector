import { useState } from "react";
import {
  ChevronDown,
  Coins,
  Mail,
  Radio,
  Skull,
  Trash2,
  UserRound,
} from "lucide-react";
import { claimable, rewardText, unread, type HoloMessage } from "./profile";
import { useAccount } from "./store";
import { uiSound } from "./soundEngine";
import "./profile.css";

const icons = { system: Radio, boss: Skull, streak: Coins, player: UserRound };
const when = (sent: number) =>
  new Date(sent).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function HoloMail() {
  const { heroes, active, profile, readMail, claimMail, discardMail } =
    useAccount();
  const hero = heroes.find((h) => h.id === active);
  const [open, set] = useState(0);
  const [status, say] = useState("");
  const list = profile.holoMail,
    waiting = list.filter(claimable);
  function claim(id?: number) {
    const text = claimMail(id);
    if (text) uiSound("mission");
    say(text || "Claim failed. Try again.");
  }
  function toggle(m: HoloMessage) {
    set(open === m.id ? 0 : m.id);
    readMail(m.id);
  }
  return (
    <section className="inbox">
      <div className="inbox-bar">
        <span>
          {unread(profile)} unread · {list.length} messages
        </span>
        {waiting.length > 1 && (
          <button disabled={!hero} onClick={() => claim()}>
            Claim all ({waiting.length})
          </button>
        )}
      </div>
      {status && (
        <div className="inbox-status" role="status">
          {status}
        </div>
      )}
      {waiting.length > 0 && (
        <p>
          {hero
            ? `Attachments go to your active hero, ${hero.species} ${hero.role} #${hero.id}.`
            : "Create a hero to claim attachments."}
        </p>
      )}
      {list.map((m) => {
        const Icon = icons[m.kind],
          reward = rewardText(m);
        return (
          <article key={m.id} className={"mail" + (m.read ? "" : " fresh")}>
            <button
              className="mail-head"
              aria-expanded={open === m.id}
              onClick={() => toggle(m)}
            >
              <Icon size={20} />
              <span className="grow">
                <strong>{m.subject}</strong>
                <small>
                  {m.from} · {when(m.sent)}
                </small>
              </span>
              <ChevronDown size={18} />
            </button>
            {open === m.id && <div className="mail-body">{m.body}</div>}
            {reward && (
              <div className="mail-attachment">
                <span>{reward}</span>
                {m.claimed ? (
                  <small>Claimed ✓</small>
                ) : (
                  <button disabled={!hero} onClick={() => claim(m.id)}>
                    Claim Attachment
                  </button>
                )}
              </div>
            )}
            {open === m.id && !claimable(m) && (
              <button className="mail-delete" onClick={() => discardMail(m.id)}>
                <Trash2 size={15} /> Delete
              </button>
            )}
          </article>
        );
      })}
      {!list.length && (
        <div className="empty">
          <Mail size={28} />
          No transmissions. Your next daily reward arrives here.
        </div>
      )}
    </section>
  );
}
