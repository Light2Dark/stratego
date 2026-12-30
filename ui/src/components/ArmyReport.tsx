import {
  CLASSIC_ARMY,
  Player,
  Rank,
  expectedArmySize,
  type Player as PlayerId,
} from "@stratego/engine";
import { portraits } from "../art/portraits.js";
import { SETUP_RANK_ORDER, rankName, rankLabel, type LabelScheme } from "../ranks.js";
import type { RecallMemory } from "../recall/index.js";
import { PieceToken } from "./PieceToken.js";

type ArmyCounts = RecallMemory["remaining"];

export function ArmyReport({
  remaining,
  human,
  active,
}: {
  remaining: ArmyCounts;
  human: PlayerId;
  active: PlayerId | null;
}) {
  return (
    <section className="army-report" aria-label="Army strength">
      {[Player.Blue, Player.Red].map((owner) => {
        const total = Object.values(remaining[owner]).reduce((sum, count) => sum + count, 0);
        return (
          <section key={owner} className={`army ${owner}`} aria-current={active === owner}>
            <div className="commander">
              <img alt="" src={portraits[owner === Player.Blue ? Rank.General : Rank.Spy]} />
              <h2>
                <span>{owner} army</span>
                <strong>{human === owner ? "You" : "Opponent"}</strong>
                <small>
                  {total} / {expectedArmySize()} left
                </small>
              </h2>
            </div>
          </section>
        );
      })}
    </section>
  );
}

export function ArmyStrip({
  owner,
  counts,
  scheme,
}: {
  owner: PlayerId;
  counts: ArmyCounts[PlayerId];
  scheme: LabelScheme;
}) {
  return (
    <section className={`army-strip ${owner}`} aria-label={`${owner} army remaining`}>
      {SETUP_RANK_ORDER.map((rank) => {
        const count = counts[rank];
        const initial = CLASSIC_ARMY[rank];
        const description = `${rankName(rank)} (${rankLabel(rank, scheme)}) · ${count} of ${initial} remaining · ${initial - count} captured`;
        return (
          <button
            type="button"
            key={rank}
            className="roster-unit"
            data-depleted={count === 0}
            aria-label={description}
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") event.currentTarget.blur();
            }}
          >
            <span className="roster-counter">
              <PieceToken rank={rank} owner={owner} scheme={scheme} revealed />
              <span key={count} className="remaining-count" aria-hidden>
                {count}
              </span>
            </span>
            <span className="rank-detail" aria-hidden>
              {description}
            </span>
          </button>
        );
      })}
    </section>
  );
}
