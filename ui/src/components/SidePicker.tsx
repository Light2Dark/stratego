import { Player, type Player as PlayerId } from "@stratego/engine";
import { PieceToken } from "./PieceToken.js";
import { Brand } from "./Brand.js";

type Props = {
  onPick: (side: PlayerId) => void;
};

const sides = [
  { player: Player.Red, name: "Red", ranks: "Bottom ranks" },
  { player: Player.Blue, name: "Blue", ranks: "Top ranks" },
] as const;

export function SidePicker({ onPick }: Props) {
  return (
    <div className="side-picker mt-5 grid gap-4 text-center">
      <Brand />
      <p className="m-0 max-w-[28rem] text-center text-[1.05rem] font-medium tracking-[0.03em] text-ink-muted">
        Choose your army. Place your forty on the parchment. Outwit a simple AI opponent.
      </p>
      <div className="grid grid-cols-2 gap-[0.85rem]">
        {sides.map(({ player, name, ranks }) => (
          <button
            key={player}
            type="button"
            aria-label={`Play as ${name}, ${ranks.toLowerCase()}`}
            className="side-btn-surface cursor-pointer rounded-[0.55rem] px-[0.85rem] pt-[1.35rem] pb-[1.15rem]"
            onClick={() => {
              onPick(player);
            }}
          >
            <span className="mb-3 flex justify-center">
              <PieceToken
                owner={player}
                rank={null}
                revealed={false}
                scheme="default"
                size="banner"
              />
            </span>
            <strong className="block font-display text-[1.15rem] font-normal tracking-[0.1em] text-brass-bright">
              {name}
            </strong>
            <span className="mt-[0.2rem] block text-[0.95rem] tracking-[0.04em] text-ink-muted">
              {ranks}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
