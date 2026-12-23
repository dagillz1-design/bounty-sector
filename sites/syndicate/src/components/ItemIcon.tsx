import type { ReactNode } from "react";
import type { Archetype, Tag } from "../data/lootCatalog";
import "./icons.css";

// Common through Beskar.
export const borders = ["#9ca3af", "#22c55e", "#3b82f6", "#a855f7", "#ef4444"];
export const exclusiveBorder = "#eab308";
// Cut-outs reuse the tile color, so every silhouette stays flat white.
const cut = { fill: "#0b0d10" };
const line = {
  fill: "none",
  stroke: "#fff",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
// Drawn on a 48 × 48 grid. Guns point right.
const art: Record<Archetype, ReactNode> = {
  pistol: (
    <>
      <path d="M5 14h27v2h11v5H32v3H22l-2 4h-4l-3 12H4l4-16H5z" />
      <path d="M12 8h14v4H12z" />
      <path {...cut} d="M11 17h14v2H11z" />
    </>
  ),
  carbine: (
    <>
      <path d="M2 18h9l3-2h21v2h11v4H35v3h-9l2 11h-6l-3-11h-3l-3 9H7l3-10-3-1-5 6z" />
      <path d="M16 10h13v4H16z" />
      <path {...cut} d="M17 19h14v2H17z" />
    </>
  ),
  scattergun: (
    <>
      <path d="M17 15h29v4H17zM17 21h29v4H17z" />
      <path d="M3 24l11-9h5v11h-5l-9 9H2z" />
      <path d="M25 27h13v5H25zM15 28h4l1 6h-4z" />
    </>
  ),
  ion: (
    <>
      <path d="M2 19h11v-4h11v14h-6l-3 9H9l3-10H8l-6 4z" />
      <path d="M26 15h4v14h-4zM32 16h4v12h-4zM38 18h3v8h-3z" />
      <path d="M41 20.5h5v3h-5z" />
      <path {...cut} d="M16 19h5v3h-5z" />
    </>
  ),
  sniper: (
    <>
      <path d="M1 22l9-3h19v1.5h15V18h3v7h-3v-1.5H29V26H18l-3 7h-5l2-7H8l-7 5z" />
      <path d="M12 12h15v4H12zM15 16h2v3h-2zM22 16h2v3h-2z" />
      <path {...line} strokeWidth="2" d="M32 25l-4 9M33 25l4 9" />
    </>
  ),
  arc: (
    <>
      <path d="M2 18h20v12h-5l-3 8H8l3-9H7l-5 4z" />
      <path d="M22 14h7v3h-4v14h4v3h-7z" />
      <path d="M39 9l-9 15h6l-3 14 12-18h-7l4-11z" />
      <path {...cut} d="M7 22h11v2H7z" />
    </>
  ),
  repeater: (
    <>
      <path d="M20 13h25v3H20zM20 18h27v3H20zM20 23h27v3H20zM20 28h25v3H20z" />
      <path d="M4 15h13v15H4z" />
      <path d="M18 11h4v22h-4zM35 11h3v22h-3z" />
      <path d="M7 30h6l-2 9H5zM5 9h10v3H9v4H5z" />
    </>
  ),
  launcher: (
    <>
      <path d="M3 15h30v11H3z" />
      <path d="M35 16h4l7 4.5-7 4.5h-4z" />
      <path d="M1 13h4v15H1zM12 27h6l-2 10h-6zM24 27h5l-1 7h-5zM14 8h10v5H14z" />
      <path {...cut} d="M9 19h18v3H9z" />
    </>
  ),
  detonator: (
    <>
      <circle cx="23" cy="28" r="16" />
      <path d="M17 6h12v7H17zM29 6h7l5 9-3 2-5-7h-4z" />
      <path {...cut} d="M6 23h34v2H6zM6 32h34v2H6z" />
      <path {...cut} d="M18 25h10v7H18z" />
      <path d="M20 27h2.5v3H20zM23.5 27H26v3h-2.5z" />
    </>
  ),
  blade: (
    <g transform="rotate(45 24 24)">
      <path d="M24-3l5 8v24H19V5z" />
      <path d="M14 30h20v4H14zM21 35h6v13h-6z" />
      <path {...cut} d="M23.2 5h1.6v21h-1.6z" />
    </g>
  ),
  jacket: (
    <>
      <path d="M16 5l8 5 8-5 8 5 5 24-7 2-3-13v20H13V23l-3 13-7-2 5-24z" />
      <path {...cut} d="M23 14h2v29h-2zM16 26h5v2h-5zM27 26h5v2h-5z" />
      <path {...cut} d="M16 9l7 6-3 5zM32 9l-7 6 3 5z" />
    </>
  ),
  plate: (
    <>
      <path d="M4 9l11-4 4 5h10l4-5 11 4 1 11-7 2-1 14-13 7-13-7-1-14-7-2z" />
      <path {...cut} d="M23 14h2v26h-2zM12 24h24v2H12zM15 32h18v2H15z" />
    </>
  ),
  visor: (
    <>
      <path d="M1 18h5v11H1zM42 18h5v11h-5z" />
      <path d="M8 14h32a2 2 0 012 2v13l-6 6h-7l-5-6-5 6h-7l-6-6V16a2 2 0 012-2z" />
      <path {...cut} d="M11 19h11v7l-3 4h-5l-3-3zM26 19h11v8l-3 3h-5l-3-4z" />
      <path d="M13 21h5l-4 5h-1zM28 21h5l-4 5h-1z" />
    </>
  ),
  tvisor: (
    <>
      <path d="M24 3c11 0 17 7 17 17v15l-8 9H15l-8-9V20C7 10 13 3 24 3z" />
      <path {...cut} d="M11 20l10 1h6l10-1v6l-10 2v14h-6V28l-10-2z" />
      <path d="M43 9h3v14h-3z" />
    </>
  ),
  mask: (
    <>
      <path d="M24 3c10 0 16 7 16 16v8l-6 6H14l-6-6v-8C8 10 14 3 24 3z" />
      <path d="M18 31h12v13H18z" />
      <circle cx="11" cy="36" r="7" />
      <circle cx="37" cy="36" r="7" />
      <circle {...cut} cx="11" cy="36" r="3" />
      <circle {...cut} cx="37" cy="36" r="3" />
      <path {...cut} d="M12 17l10 3v6h-6l-4-4zM36 17l-10 3v6h6l4-4z" />
      <path {...cut} d="M21 35h6v2h-6zM21 39h6v2h-6z" />
    </>
  ),
  cloak: (
    <>
      <path d="M24 3c6 0 9 5 9 11 6 4 10 15 11 28l-8-3-6 5-6-4-6 4-6-5-8 3c1-13 5-24 11-28 0-6 3-11 9-11z" />
      <path {...cut} d="M24 8c3 0 5 3 5 7l-5 5-5-5c0-4 2-7 5-7z" />
      <path
        {...cut}
        d="M23 24h2v13h-2zM14 26l2 .5-2 10h-2zM34 26l-2 .5 2 10h2z"
      />
    </>
  ),
  belt: (
    <>
      <path d="M2 14h44v8H2z" />
      <path d="M5 25h8v11H5zM35 25h8v11h-8z" />
      <path d="M17 10h14v16H17z" />
      <path {...cut} d="M20 13h8v10h-8z" />
      <path d="M22.5 13h3v10h-3z" />
      <path {...cut} d="M5 28h8v1.6H5zM35 28h8v1.6h-8z" />
    </>
  ),
  jetpack: (
    <>
      <path d="M14 3c4 0 7 4 7 9v18H7V12c0-5 3-9 7-9zM34 3c4 0 7 4 7 9v18H27V12c0-5 3-9 7-9z" />
      <path d="M20 12h8v12h-8zM9 32h10l2 4H7zM29 32h10l2 4H27z" />
      <path d="M10 38h8l-4 8zM30 38h8l-4 8z" />
      <path {...cut} d="M10 15h8v2h-8zM30 15h8v2h-8z" />
    </>
  ),
  speeder: (
    <>
      <path d="M2 25l12-3 4-5h9l4 5h9l7 5-6 4H12z" />
      <path d="M31 22l4-9h5v3h-3l-3 7zM14 13h9v4h-9z" />
      <path d="M8 34h28v3H8z" />
    </>
  ),
  starship: (
    <>
      <path d="M24 2l5 12v10l15 11v5l-15-4v6l-5 3-5-3v-6L4 40v-5l15-11V14z" />
      <path {...cut} d="M24 10l2 5v5h-4v-5z" />
    </>
  ),
  stim: (
    <g transform="rotate(45 24 24)">
      <path d="M17 1h14v4H17zM22 5h4v6h-4zM15 11h18v4H15zM17 16h14v19H17zM21 36h6v3h-6zM23 39h2v9h-2z" />
      <path {...cut} d="M20 20h6v2h-6zM20 25h6v2h-6zM20 30h6v2h-6z" />
    </g>
  ),
  chip: (
    <>
      <path d="M11 11h26v26H11z" />
      <path d="M15 4h3v6h-3zM22.5 4h3v6h-3zM30 4h3v6h-3zM15 38h3v6h-3zM22.5 38h3v6h-3zM30 38h3v6h-3zM4 15h6v3H4zM4 22.5h6v3H4zM4 30h6v3H4zM38 15h6v3h-6zM38 22.5h6v3h-6zM38 30h6v3h-6z" />
      <path {...cut} d="M17 17h14v14H17z" />
      <path d="M21 21h6v6h-6z" />
    </>
  ),
  insignia: (
    <>
      <path d="M24 3l17 7v14c0 10-7 17-17 21C14 41 7 34 7 24V10z" />
      <path
        {...cut}
        d="M24 11l3.5 8 8.5.8-6.5 5.7 2 8.5-7.5-4.5-7.5 4.5 2-8.5-6.5-5.7 8.5-.8z"
      />
    </>
  ),
};
export function ItemIcon({
  kind,
  tier = 0,
  tag,
  empty,
}: {
  kind: Archetype;
  tier?: number;
  tag?: Tag;
  // Dims the slot when nothing is equipped.
  empty?: boolean;
}) {
  return (
    <span
      className="item-icon"
      data-kind={kind}
      style={{
        borderColor: tag ? exclusiveBorder : borders[tier],
        opacity: empty ? 0.45 : undefined,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" fill="#fff" focusable="false">
        {art[kind]}
      </svg>
    </span>
  );
}
export const ItemTag = ({ tag }: { tag?: Tag }) =>
  tag ? <b className="item-tag">{tag}</b> : null;
