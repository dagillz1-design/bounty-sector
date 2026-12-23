import type { Hero } from "./store";
import { maxLevel, nextGoal, prestigeBonus, prestigeCap } from "./progression";

export function PrestigeBadge({ h }: { h: Hero }) {
  return h.rimRank > 0 ? (
    <b className="prestige-badge" aria-label={"Prestige Rank " + h.rimRank}>
      ✦ {h.rimRank}
    </b>
  ) : null;
}
export function PrestigePanel({ h }: { h: Hero }) {
  const next = nextGoal(h),
    bonus = prestigeBonus(h);
  return (
    <>
      <h2>Outer Rim Prestige</h2>
      <div className="market">
        <div className="stock">
          {h.level < maxLevel ? (
            <>
              Unlocks at Level {maxLevel}
              <small>
                XP earned at Level {maxLevel} becomes Prestige XP. Your level,
                gear and progress never reset.
              </small>
            </>
          ) : (
            <>
              Rank {h.rimRank} <PrestigeBadge h={h} />
              <progress value={next.value} max={next.max} />
              <small>
                {next.value.toLocaleString("en-US")} /{" "}
                {next.max.toLocaleString("en-US")} XP to {next.long}
              </small>
              <small className="text-amber-300">
                +{bonus}% Max HP · +{bonus}% Attack · +{bonus}% Rare Drop Rate
              </small>
            </>
          )}
          <small>
            Each rank adds 1% to all three, up to {prestigeCap}%. Ranks past{" "}
            {prestigeCap} keep counting on your badge.
          </small>
        </div>
      </div>
    </>
  );
}
