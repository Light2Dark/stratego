import { BOARD_SIZE, coordsEqual, type Coord } from "@stratego/engine";
import { toDisplay } from "../game/orientation.js";

type Props = { path: readonly Coord[]; step: number | null; flipped: boolean };

function center({ col, row }: Coord) {
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

// Count shared unit edges so a short return along part of a scout move gets its own lane.
function segments(path: readonly Coord[], current: Coord) {
  const counts = new Map<string, number>();
  const moves = path.flatMap((to, index) => {
    const from = path[index - 1];
    if (!from) return [];
    const vertical = from.col === to.col;
    const delta = vertical ? to.row - from.row : to.col - from.col;
    const low = vertical ? Math.min(from.row, to.row) : Math.min(from.col, to.col);
    const axis = vertical ? `v${to.col}` : `h${to.row}`;
    const edges = Array.from({ length: Math.abs(delta) }, (_, i) => `${axis}:${low + i}`);
    const lane = Math.max(0, ...edges.map((edge) => counts.get(edge) ?? 0));
    for (const edge of edges) counts.set(edge, lane + 1);
    // Shift short arrows away from the piece covering one end of the line.
    const inset = Math.abs(delta) === 1 ? 17 : 0;
    const shift = coordsEqual(from, current) ? inset : coordsEqual(to, current) ? -inset : 0;
    return [{ from: center(from), to: center(to), index, vertical, delta, edges, lane, shift }];
  });
  return moves.map((move) => {
    const { from, to, vertical, delta, edges, lane } = move;
    const lanes = Math.max(...edges.map((edge) => counts.get(edge) ?? 1));
    const offset = lanes === 1 ? 0 : lanes === 2 ? (lane === 0 ? -19 : 19) : ((lane % 3) - 1) * 32;
    const x = (from.x + to.x) / 2 + (vertical ? offset : 0);
    const y = (from.y + to.y) / 2 + (vertical ? 0 : offset);
    const angle = vertical ? Math.sign(delta) * 90 : delta > 0 ? 0 : 180;
    const line = vertical
      ? `M ${from.x} ${from.y} L ${x} ${from.y + Math.sign(delta) * 24} V ${to.y - Math.sign(delta) * 24} L ${to.x} ${to.y}`
      : `M ${from.x} ${from.y} L ${from.x + Math.sign(delta) * 24} ${y} H ${to.x - Math.sign(delta) * 24} L ${to.x} ${to.y}`;
    const along = Math.sign(delta) * move.shift;
    return {
      index: move.index,
      x: x + (vertical ? 0 : along),
      y: y + (vertical ? along : 0),
      angle,
      line,
      numbered: lanes > 1,
    };
  });
}

export function MovementTrail({ path, step, flipped }: Props) {
  const displayPath = path.map((coord) => toDisplay(coord, flipped));
  const current = displayPath.at(-1);
  if (!displayPath[0] || !current || displayPath.length < 2) return null;
  const moves = segments(
    step === null ? displayPath : displayPath.slice(step - 1, step + 1),
    current,
  );
  const start = center(displayPath[(step ?? 1) - 1] ?? displayPath[0]);
  return (
    <svg
      className="movement-trail"
      viewBox={`0 0 ${BOARD_SIZE * 100} ${BOARD_SIZE * 100}`}
      aria-hidden
    >
      {moves.map(({ index, line }) => (
        <path key={index} d={line} stroke="#fff1c2" strokeWidth="11" />
      ))}
      {moves.map(({ index, line }) => (
        <path key={index} d={line} stroke="currentColor" strokeWidth="6" />
      ))}
      <circle
        cx={start.x}
        cy={start.y}
        r="11"
        fill="#fff1c2"
        stroke="currentColor"
        strokeWidth="6"
      />
      {moves.map(({ index, x, y, angle, numbered }) => (
        <g key={index} transform={`translate(${x} ${y})`}>
          <path
            transform={`rotate(${angle})`}
            d={numbered ? "M -15 -15 H 7 L 20 0 L 7 15 H -15 Z" : "M -10 -13 L 13 0 L -10 13 Z"}
            fill="currentColor"
            stroke="#fff1c2"
            strokeWidth="4"
            paintOrder="stroke"
          />
          {numbered ? (
            <text
              textAnchor="middle"
              y="7"
              fill="#fff1c2"
              fontSize={index > 9 ? 18 : 24}
              fontWeight="bold"
            >
              {index}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
