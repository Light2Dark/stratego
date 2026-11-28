import { BOARD_SIZE, type Coord } from "@stratego/engine";

type Props = {
  path: readonly Coord[];
};

/** SVG overlay of a piece’s visited squares. Pointer-events none so moves stay usable. */
export function MovementTrail({ path }: Props) {
  if (path.length === 0) return null;

  const points = path.map((c) => ({
    x: ((c.col + 0.5) / BOARD_SIZE) * 100,
    y: ((c.row + 0.5) / BOARD_SIZE) * 100,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg className="movement-trail" viewBox="0 0 100 100" aria-hidden>
      {points.length > 1 ? (
        <polyline
          className="movement-trail-line"
          points={polyline}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {points.map((p, i) => (
        <g key={`${p.x}-${p.y}-${i}`}>
          <circle className="movement-trail-dot" cx={p.x} cy={p.y} r={1.7} />
          {i === points.length - 1 ? (
            <circle className="movement-trail-tip" cx={p.x} cy={p.y} r={2.6} />
          ) : null}
        </g>
      ))}
    </svg>
  );
}
