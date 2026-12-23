import "./icons.css";

// Common through Beskar.
export const fills = ["#e5e7eb", "#2e7d32", "#1e40af", "#6b21a8", "#991b1b"];
export const shades = ["White", "Green", "Blue", "Purple", "Red"];
export function ContrabandIcon({ tier }: { tier: number }) {
  const ink = tier > 2 ? "#fff" : "#0b0d10";
  return (
    <span
      className="item-icon"
      data-crate={tier}
      style={{ background: fills[tier], borderColor: fills[tier] }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke={ink}
        strokeWidth="2.2"
        strokeLinejoin="round"
        focusable="false"
      >
        <path d="M24 3l18.2 10.5v21L24 45 5.8 34.5v-21z" />
        <path d="M24 12l11 19H13z" />
        <path d="M24 3v9M5.8 13.5L24 12l18.2 1.5M5.8 13.5L13 31l-7.2 3.5M42.2 13.5L35 31l7.2 3.5M13 31l11 14 11-14" />
        <path
          fill={ink}
          stroke="none"
          d="M24 19.5a3 3 0 011.5 5.6l.8 3.4h-4.6l.8-3.4A3 3 0 0124 19.5z"
        />
      </svg>
    </span>
  );
}
