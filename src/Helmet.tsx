export const colors = ["#39ebdc", "#ffbd36", "#ff603c"];
export function Helmet({ i }: { i: number }) {
  const c = colors[i],
    metal = "url(#metal" + i + ")";
  return (
    <svg viewBox="0 0 120 148" aria-hidden="true">
      <defs>
        <linearGradient id={"metal" + i} x2="0.3" y2="1">
          {["#fff", c, "#223044", "#070c14", c, "#17232c"].map((s, n) => (
            <stop key={n} offset={n / 5} stopColor={s} />
          ))}
        </linearGradient>
      </defs>
      <g stroke={c} fill="none" strokeWidth=".65">
        <circle cx="60" cy="74" r="49" opacity=".5" />
        <circle cx="60" cy="74" r="46" strokeDasharray="1 2" />
        <path
          opacity=".7"
          d={
            [
              "M60 9L113 103H7ZM12 49H108L60 134Z",
              "M60 9L114 74L60 139L6 74ZM9 109L60 24L111 109Z",
              "M9 39H111L60 132ZM10 107H110L60 17Z",
            ][i]
          }
        />
        <path d="M60 3V142M2 74H118M49 128H71M55 132H65" opacity=".6" />
        {[10, 110].map((x) => (
          <circle key={x} cx={x} cy="74" r="3" fill="#10141b" />
        ))}
        <path fill={c} d="M60 10l3 5-3 5-3-5zM60 135l2 3-2 3-2-3z" />
      </g>
      {!i && <path stroke={c} d="M91 71V24h-7v4h7" fill="#152434" />}
      {[false, true].map((f) => (
        <g
          key={String(f)}
          transform={f ? "translate(120 0) scale(-1 1)" : ""}
          stroke="#050911"
          strokeWidth="1.3"
          strokeLinejoin="round"
        >
          <path
            fill="#101923"
            stroke={c}
            strokeWidth=".7"
            d={
              [
                "M61 33Q30 33 29 64L24 67V83L30 86V101L53 114H61",
                "M61 31H43L28 46V58L21 63V86L32 94L39 108L54 117H61",
                "M61 33Q33 32 30 56L24 60V85L32 88L40 103L60 115",
              ][i]
            }
          />
          <path
            fill={metal}
            d={
              [
                "M61 34Q31 33 30 62L60 58",
                "M61 34H45L31 48V58L44 51H61",
                "M61 35Q37 34 32 58L44 54L60 62",
              ][i]
            }
          />
          <path fill={f ? "#293542" : "#53616d"} d="M60 36H53L55 54L60 56" />
          <path fill={metal} d="M29 60L23 65V82L30 86Z" />
          <path
            fill="#030609"
            d={
              [
                "M30 64L61 60V111L55 107L52 76L31 71Z",
                "M31 61L45 54H61V88L48 81L34 76Z",
                "M31 61L46 56L60 65V82L39 76Z",
              ][i]
            }
          />
          <path
            fill={c}
            stroke="none"
            d={
              [
                "M31 65L60 62V99L57 71Z",
                "M33 65L45 58H60V60L46 61Z",
                "M33 64L58 70L54 74L38 71Z",
              ][i]
            }
          />
          <path
            fill={metal}
            d={
              [
                "M31 73L51 78L54 111L31 99Z",
                "M30 72L42 81L50 83L60 96V115L39 103Z",
                "M30 69L52 79L59 88V113L37 98Z",
              ][i]
            }
          />
          <path fill="#18232e" d="M34 80L47 88L51 105L36 96Z" />
          <path stroke={c} fill="none" d="M37 87L44 92L46 99" />
          {i === 1 && <path fill={metal} d="M60 79L51 83L45 99L60 110Z" />}
          {i === 2 && (
            <>
              <circle cx="40" cy="91" r="9" fill={metal} />
              <circle cx="40" cy="91" r="5" fill="#121821" />
              <path fill={metal} d="M60 78L51 85V99L60 104Z" />
            </>
          )}
          {i > 0 && (
            <path stroke="#050911" strokeWidth="2" d="M56 88V98M53 90V96" />
          )}
          <path
            stroke="#fff"
            opacity={f ? 0.22 : 0.65}
            strokeWidth=".8"
            d="M33 54L40 42L49 38M33 77L47 85"
          />
        </g>
      ))}
    </svg>
  );
}
