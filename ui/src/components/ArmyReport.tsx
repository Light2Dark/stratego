import { portraits } from "../art/portraits.js";
import {
  Rank,
  CLASSIC_ARMY,
  Player,
  countRanksOnBoard,
  type Player as PlayerId,
} from "@stratego/engine";
import type { Session } from "../game/session.js";
import { SETUP_RANK_ORDER, rankName, type LabelScheme } from "../ranks.js";
import { PieceToken } from "./PieceToken.js";

type Props = { session: Session; scheme: LabelScheme };

export function ArmyReport({ session, scheme }: Props) {
  return (
    <section className="army-report" aria-label="Army strength">
      {[Player.Blue, Player.Red].map((owner) => (
        <Army key={owner} session={session} owner={owner} scheme={scheme} />
      ))}
    </section>
  );
}

function Army({ session, owner, scheme }: Props & { owner: PlayerId }) {
  const counts = countRanksOnBoard(session.state.board, owner);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const active = session.mode === "playing" && session.state.turn === owner;
  const losses = SETUP_RANK_ORDER.filter((rank) => counts[rank] < CLASSIC_ARMY[rank]);
  return (
    <section className={`army ${owner}`} aria-current={active}>
      <div className="commander">
        <img alt="" src={portraits[owner === Player.Blue ? Rank.General : Rank.Spy]} />
        <h2>
          <span>{owner} army</span>
          <strong>{session.human === owner ? "You" : "Opponent"}</strong>
          <small>{total} in play</small>
        </h2>
      </div>
      {losses.length > 0 && (
        <div className="losses">
          {losses.map((rank) => {
            const count = CLASSIC_ARMY[rank] - counts[rank];
            const description = `${rankName(rank)} losses · ${count}`;
            return (
              <span key={rank} title={description}>
                <PieceToken owner={owner} rank={rank} scheme={scheme} revealed size="tray" />
                <span aria-hidden>×{count}</span>
                <span className="sr-only">{description}</span>
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
