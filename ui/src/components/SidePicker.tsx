import { Player, type Player as PlayerId } from "@stratego/engine";
import { Brand } from "./Brand.js";

type Props = {
  onPick: (side: PlayerId) => void;
};

const sides = [
  { player: Player.Red, name: "Red", ranks: "Bottom ranks", swatchClass: "swatch-red" },
  { player: Player.Blue, name: "Blue", ranks: "Top ranks", swatchClass: "swatch-blue" },
] as const;

export function SidePicker({ onPick }: Props) {
  return (
    <div className="mt-5 grid gap-4 text-center">
      <Brand />
      <p className="m-0 max-w-[28rem] text-center text-[1.05rem] font-medium tracking-[0.03em] text-ink-muted">
        Choose your army. Place your forty on the parchment. Outwit a simple AI opponent.
      </p>
      <div className="grid grid-cols-2 gap-[0.85rem]">
        {sides.map(({ player, name, ranks, swatchClass }) => (
          <button
            key={player}
            type="button"
            aria-label={`Play as ${name}, ${ranks.toLowerCase()}`}
            className="side-btn-surface cursor-pointer rounded-[0.55rem] px-[0.85rem] pt-[1.35rem] pb-[1.15rem]"
            onClick={() => {
              onPick(player);
            }}
          >
            <div
              className={`${swatchClass} mx-auto mb-3 size-14 rounded-full border-[2.5px] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_16px_var(--shadow)]`}
            />
            <strong className="block font-display text-[1.15rem] tracking-[0.1em] text-brass-bright">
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
