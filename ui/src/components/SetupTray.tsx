import { type Player as PlayerId, type Rank } from "@stratego/engine";
import { SETUP_RANK_ORDER, rankName, type LabelScheme } from "../ranks.js";
import { PieceToken } from "./PieceToken.js";

type Props = {
  human: PlayerId;
  remaining: Readonly<Record<Rank, number>>;
  selectedRank: Rank | null;
  scheme: LabelScheme;
  onSelect: (rank: Rank) => void;
};

export function SetupTray({ human, remaining, selectedRank, scheme, onSelect }: Props) {
  return (
    <div className="tray" role="group" aria-label="Pieces to place">
      {SETUP_RANK_ORDER.map((rank) => {
        const count = remaining[rank];
        if (count <= 0) return null;
        const active = selectedRank === rank;
        const name = rankName(rank);
        return (
          <button
            key={rank}
            type="button"
            aria-pressed={active}
            aria-label={`${name}, ${count} remaining`}
            className={`tray-item${active ? " active" : ""}`}
            onClick={() => {
              onSelect(rank);
            }}
            title={name}
          >
            <PieceToken
              rank={rank}
              owner={human}
              scheme={scheme}
              revealed
              size="tray"
            />
            <span className="count" aria-hidden>
              ×{count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
