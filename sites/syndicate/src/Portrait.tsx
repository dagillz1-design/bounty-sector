import { Skull } from "lucide-react";
import tusken from "./portraits/tusken.webp?inline";
import jawa from "./portraits/jawa.webp?inline";
import rodian from "./portraits/rodian.webp?inline";
import droid from "./portraits/droid.webp?inline";
import scout from "./portraits/scout.webp?inline";

import pyke from "./portraits/pyke.webp?inline";
import guard from "./portraits/guard.webp?inline";
import death from "./portraits/death.webp?inline";
import hunter from "./portraits/hunter.webp?inline";
import elite from "./portraits/elite.webp?inline";

import scoutElite from "./portraits/scout-elite.webp?inline";
import hunterElite from "./portraits/hunter-elite.webp?inline";
export const elitePortraits: Record<string, string> = {
  "Death Trooper": elite,
  "Imperial Scout": scoutElite,
  "Rival Guild Hunter": hunterElite,
};
const portraits: Record<string, string> = {
  "Syndicate Enforcer": pyke,
  "Shadow Droid": droid,
  "Maw Horror": guard,
  "Rogue Bounty King": hunterElite,
  "Tusken Raider": tusken,
  "Jawa Scavenger": jawa,
  "Rodian Thug": rodian,
  "Rogue IG-Droid": droid,
  "Imperial Scout": scout,
  "Pyke Enforcer": pyke,
  "Gamorrean Guard": guard,
  "Death Trooper": death,
  "Rival Guild Hunter": hunter,
};

export function Portrait({ name, tier = 1 }: { name: string; tier?: number }) {
  const src =
    tier >= 4 ? (elitePortraits[name] ?? portraits[name]) : portraits[name];
  return src ? (
    <img
      className="codex-art"
      style={{
        filter: (
          {
            "Syndicate Enforcer": "hue-rotate(290deg)",
            "Shadow Droid": "hue-rotate(195deg)",
            "Maw Horror": "hue-rotate(105deg)",
            "Rogue Bounty King": "hue-rotate(35deg) brightness(1.3)",
          } as Record<string, string>
        )[name],
      }}
      src={src}
      alt=""
    />
  ) : (
    <Skull strokeWidth={1.3} aria-hidden="true" />
  );
}

import { useRef, useState, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";

export function PortraitViewer({
  name,
  tier = 1,
  level,
  children,
}: {
  name: string;
  tier?: number;
  level: number;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [variant, setVariant] = useState(tier);
  const combat = !!children;
  const hasElite = !!elitePortraits[name];
  return (
    <>
      <button
        className={combat ? "foe portrait" : "dossier-button"}
        aria-label={"View " + name + " portrait"}
        onClick={(e) => {
          setVariant((e.target as HTMLElement).closest(".elite") ? 4 : tier);
          dialog.current?.showModal();
        }}
      >
        {combat ? (
          <>
            {children}
            <Portrait name={name} tier={tier} />
          </>
        ) : (
          <>
            <span className="codex-frame">
              <Portrait name={name} />
            </span>
            <span className="dossier-summary">
              {name}
              <small>Lv {level}/99</small>
              <progress max={99} value={level} />
              <small>+{level * 0.5}% XP and Credits</small>
            </span>
            {hasElite && (
              <span className="elite">
                <Portrait name={name} tier={4} />
                IV–V
              </span>
            )}
            <ChevronRight size={17} />
          </>
        )}
      </button>
      <dialog
        ref={dialog}
        aria-label={name}
        className="portrait-viewer"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <button
            aria-label="Close portrait"
            className="close-art"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <strong>{name}</strong>
          <Portrait name={name} tier={variant} />
          {hasElite && (
            <div className="variants">
              {[1, 4].map((t) => (
                <button
                  key={t}
                  aria-pressed={variant >= 4 === (t === 4)}
                  onClick={() => setVariant(t)}
                >
                  {t === 1 ? "Tiers I–III" : "Tiers IV–V"}
                </button>
              ))}
            </div>
          )}
          <small>
            Lv {level}/99 · +{level * 0.5}% XP and Credits
          </small>
        </div>
      </dialog>
    </>
  );
}
