import { Player, type Player as PlayerId, type Rank } from "@stratego/engine";
import { SETUP_RANK_ORDER, rankLabel, rankName, type LabelScheme } from "../ranks.js";

type Props = {
  human: PlayerId;
  remaining: Readonly<Record<Rank, number>>;
  selectedRank: Rank | null;
  scheme: LabelScheme;
  onSelect: (rank: Rank) => void;
};

export function SetupTray({ human, remaining, selectedRank, scheme, onSelect }: Props) {
  const color = human === Player.Red ? "red" : "blue";
  return (
    <div className="tray" role="listbox" aria-label="Pieces to place">
      {SETUP_RANK_ORDER.map((rank) => {
        const count = remaining[rank];
        if (count <= 0) return null;
        const active = selectedRank === rank;
        return (
          <button
            key={rank}
            type="button"
            role="option"
            aria-selected={active}
            className={`tray-item${active ? " active" : ""}`}
            onClick={() => {
              onSelect(rank);
            }}
            title={rankName(rank)}
          >
            <span className={`tray-piece ${color}`}>{rankLabel(rank, scheme)}</span>
            <span className="count">×{count}</span>
          </button>
        );
      })}
    </div>
  );
}
