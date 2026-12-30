import { type Player as PlayerId, type Rank } from "@stratego/engine";
import { clsx } from "clsx";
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
    <div
      className="tray-surface grid grid-cols-6 gap-[0.4rem] rounded-[0.45rem] px-[0.45rem] py-[0.55rem]"
      role="group"
      aria-label="Pieces to place"
    >
      {SETUP_RANK_ORDER.map((rank) => {
        const count = remaining[rank];

        const active = selectedRank === rank;
        const name = rankName(rank);
        return (
          <button
            key={rank}
            type="button"
            disabled={!count}
            aria-pressed={active}
            aria-label={`${name}, ${count} remaining`}
            className={clsx(
              "flex min-w-0 cursor-pointer disabled:cursor-default disabled:opacity-35 flex-col items-center gap-[0.2rem] rounded-[0.4rem] border py-1 transition-colors",
              active
                ? "border-brass bg-[rgba(212,176,106,0.18)] shadow-[0_0_0_1px_rgba(240,216,144,0.25)]"
                : "border-transparent bg-black/20",
            )}
            onClick={() => {
              onSelect(rank);
            }}
            title={name}
          >
            <PieceToken rank={rank} owner={human} scheme={scheme} revealed size="tray" />
            <span
              className="text-[0.8rem] font-semibold tracking-[0.04em] text-ink-muted"
              aria-hidden
            >
              ×{count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
