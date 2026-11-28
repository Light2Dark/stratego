import {
  BOARD_SIZE,
  coordKey,
  coordsEqual,
  isInSetupZone,
  type Board,
  type Cell,
  type Coord,
  type MoveEvent,
  type Player as PlayerId,
} from "@stratego/engine";
import { useMemo } from "react";
import { rankName, type LabelScheme } from "../ranks.js";
import { PieceToken } from "./PieceToken.js";

type Props = {
  board: Board;
  human: PlayerId;
  selected: Coord | null;
  legal: readonly Coord[];
  setupHighlight: boolean;
  lastMove: MoveEvent | null;
  scheme: LabelScheme;
  revealedIds: ReadonlySet<string>;
  onCell: (coord: Coord) => void;
};

export function BoardView({
  board,
  human,
  selected,
  legal,
  setupHighlight,
  lastMove,
  scheme,
  revealedIds,
  onCell,
}: Props) {
  const legalKeys = useMemo(() => new Set(legal.map(coordKey)), [legal]);
  const moveStamp = lastMove
    ? `${coordKey(lastMove.from)}-${coordKey(lastMove.to)}-${lastMove.mover.id}`
    : null;
  const animKey = lastMove ? coordKey(lastMove.to) : null;
  const hitKey = lastMove?.combat ? coordKey(lastMove.to) : null;

  const cells = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const coord = { row, col };
      const cell = board[row]?.[col];
      if (!cell) continue;
      const key = coordKey(coord);
      const isLake = cell.kind === "lake";
      const isSelected = selected !== null && coordsEqual(selected, coord);
      const isLegal = legalKeys.has(key);
      const isAttack =
        isLegal && cell.kind === "piece" && cell.piece.owner !== human;
      const checker = (row + col) % 2 === 0 ? "light" : "dark";
      const inSetup = setupHighlight && isInSetupZone(human, coord);
      const isMoving = animKey === key;
      const isHit = hitKey === key;
      const revealed =
        cell.kind === "piece" &&
        (cell.piece.owner === human || revealedIds.has(cell.piece.id));

      cells.push(
        <button
          key={key}
          type="button"
          className={[
            "cell",
            isLake ? "lake" : checker,
            isSelected ? "selected" : "",
            isLegal ? "legal" : "",
            isAttack ? "attack" : "",
            inSetup ? "setup-zone" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={cellAriaLabel(coord, cell, human, revealed)}
          disabled={isLake}
          onClick={() => {
            if (!isLake) onCell(coord);
          }}
        >
          {cell.kind === "piece" ? (
            <PieceToken
              key={isMoving && moveStamp ? `${key}-${moveStamp}` : key}
              rank={cell.piece.rank}
              owner={cell.piece.owner}
              scheme={scheme}
              revealed={revealed}
              moving={isMoving}
              hit={isHit}
            />
          ) : null}
        </button>,
      );
    }
  }

  return (
    <div className="board-shell">
      <div className="board" role="group" aria-label="Stratego board">
        {cells}
        {lastMove?.combat && moveStamp ? (
          <div
            key={moveStamp}
            className="combat-flash"
            style={{
              ["--cx" as string]: `${((lastMove.to.col + 0.5) / BOARD_SIZE) * 100}%`,
              ["--cy" as string]: `${((lastMove.to.row + 0.5) / BOARD_SIZE) * 100}%`,
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function cellAriaLabel(
  coord: Coord,
  cell: Cell,
  human: PlayerId,
  revealed: boolean,
): string {
  const base = `Row ${coord.row + 1}, column ${coord.col + 1}`;
  if (cell.kind === "lake") return `${base}, lake`;
  if (cell.kind === "empty") return `${base}, empty`;
  const side = cell.piece.owner === human ? "your" : "opponent";
  if (!revealed) return `${base}, ${side} piece, hidden`;
  return `${base}, ${side} ${rankName(cell.piece.rank)}`;
}
