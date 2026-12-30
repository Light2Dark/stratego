import type { Player } from "@stratego/engine";
import { toDisplay } from "../game/orientation.js";
import type { MoveMarkData } from "../recall/types.js";

export function MoveMark({
  move,
  owner,
  flipped,
}: {
  move: MoveMarkData;
  owner: Player;
  flipped: boolean;
}) {
  const from = toDisplay(move.from, flipped);
  const to = toDisplay(move.to, flipped);
  const angle = (Math.atan2(to.row - from.row, to.col - from.col) * 180) / Math.PI;
  return (
    <svg className={`move-mark ${owner}`} viewBox="0 0 100 100" aria-hidden>
      <g transform={`rotate(${angle} 50 50)`}>
        {move.combat ? (
          <g className="crossed-swords" transform="translate(31 50) rotate(-12)">
            <path d="M-15 19 L14 -12 17 -20 10 -16 -18 16 Z M-16 9l8 8 M-18 19l2 2" />
            <path d="M15 19 L-14 -12 -17 -20 -10 -16 18 16 Z M16 9l-8 8 M18 19l-2 2" />
          </g>
        ) : null}
        <path className="ink-dot" d="M45 48q1 -5 6 -4t5 6q-2 7 -8 5t-3 -7Z" />
        <path
          pathLength="1"
          className="ink-stroke"
          d="M50 50 Q66 37 86 51 L91 55 M80 41 L92 55 74 56"
        />
        <path className="ink-detail" d="M53 47 Q73 38 91 54 M77 58l13 -2" />
      </g>
    </svg>
  );
}
