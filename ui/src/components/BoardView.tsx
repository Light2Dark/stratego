import {
  BOARD_SIZE,
  coordKey,
  coordsEqual,
  forEachPiece,
  isInSetupZone,
  type Board,
  type Cell,
  type Coord,
  type MoveEvent,
  type Piece,
  type Player as PlayerId,
} from "@stratego/engine";
import { useCallback, useMemo, useRef, useState } from "react";
import { rankName, type LabelScheme } from "../ranks.js";
import {
  MovementTrail,
  canShowMovementHistory,
  knownRank,
  pathForPiece,
  shouldShowMovedMark,
  shouldShowNoteMark,
  type RecallMemory,
  type RecallToggles,
} from "../recall/index.js";
import { PieceToken } from "./PieceToken.js";

const LONG_PRESS_MS = 480;

type Props = {
  board: Board;
  human: PlayerId;
  selected: Coord | null;
  legal: readonly Coord[];
  setupHighlight: boolean;
  lastMove: MoveEvent | null;
  scheme: LabelScheme;
  revealedIds: ReadonlySet<string>;
  recall: RecallMemory;
  toggles: RecallToggles;
  onCell: (coord: Coord) => void;
  /** When Notes is on, focus/long-press/select targets this piece for annotation. */
  onNoteTarget?: ((pieceId: string) => void) | undefined;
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
  recall,
  toggles,
  onCell,
  onNoteTarget,
}: Props) {
  const legalKeys = useMemo(() => new Set(legal.map(coordKey)), [legal]);
  const moveStamp = lastMove
    ? `${coordKey(lastMove.from)}-${coordKey(lastMove.to)}-${lastMove.mover.id}`
    : null;
  const animKey = lastMove ? coordKey(lastMove.to) : null;
  const hitKey = lastMove?.combat ? coordKey(lastMove.to) : null;

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const longTimer = useRef<number | null>(null);
  /** Cell key whose long-press should swallow only the following same-cell click. */
  const suppressClickKey = useRef<string | null>(null);
  const suppressClearTimer = useRef<number | null>(null);

  const piecesById = useMemo(() => {
    const map = new Map<string, Piece>();
    forEachPiece(board, (_coord, piece) => {
      map.set(piece.id, piece);
    });
    return map;
  }, [board]);

  const clearLongTimer = useCallback(() => {
    if (longTimer.current !== null) {
      window.clearTimeout(longTimer.current);
      longTimer.current = null;
    }
  }, []);

  const clearSuppressSoon = useCallback(() => {
    if (suppressClearTimer.current !== null) {
      window.clearTimeout(suppressClearTimer.current);
    }
    // If the browser never fires click after a long-press, drop the latch
    // before the next intentional tap on another cell.
    suppressClearTimer.current = window.setTimeout(() => {
      suppressClickKey.current = null;
      suppressClearTimer.current = null;
    }, 0);
  }, []);

  const eligibleId = useCallback(
    (pieceId: string | null): string | null => {
      if (!pieceId) return null;
      const piece = piecesById.get(pieceId);
      if (!piece) return null;
      if (!canShowMovementHistory(toggles, piece, human, recall)) return null;
      return pieceId;
    },
    [piecesById, toggles, human, recall],
  );

  const activeInspectId = eligibleId(hoverId) ?? eligibleId(focusId);
  const trailPath = activeInspectId ? pathForPiece(recall, activeInspectId) : [];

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
      const piece = cell.kind === "piece" ? cell.piece : null;
      const permanentlyKnown =
        piece !== null && knownRank(recall, piece.id, toggles) !== null;
      const revealed =
        piece !== null &&
        (piece.owner === human ||
          revealedIds.has(piece.id) ||
          permanentlyKnown);
      const historyEligible =
        piece !== null && canShowMovementHistory(toggles, piece, human, recall);
      const inspectPiece = historyEligible ? piece : null;
      const showMoved =
        piece !== null && shouldShowMovedMark(toggles, recall, piece.id);
      const showNote =
        piece !== null && shouldShowNoteMark(toggles, recall, piece.id);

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
            activeInspectId && piece?.id === activeInspectId ? "inspecting" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={cellAriaLabel(
            coord,
            cell,
            human,
            revealed,
            historyEligible,
            showMoved,
            showNote,
          )}
          disabled={isLake}
          onClick={() => {
            if (suppressClickKey.current === key) {
              suppressClickKey.current = null;
              return;
            }
            suppressClickKey.current = null;
            if (!isLake) onCell(coord);
          }}
          onPointerEnter={() => {
            setHoverId(inspectPiece ? inspectPiece.id : null);
          }}
          onPointerLeave={() => {
            clearLongTimer();
            setHoverId((cur) => (inspectPiece && cur === inspectPiece.id ? null : cur));
          }}
          onFocus={() => {
            if (inspectPiece) setFocusId(inspectPiece.id);
            if (toggles.notes && piece) onNoteTarget?.(piece.id);
          }}
          onBlur={() => {
            setFocusId((cur) => (inspectPiece && cur === inspectPiece.id ? null : cur));
          }}
          onPointerDown={(e) => {
            const historyTarget = inspectPiece;
            const noteTarget = toggles.notes ? piece : null;
            if (!historyTarget && !noteTarget) return;
            if (e.pointerType === "mouse" && !noteTarget) return;
            // Mouse: notes can latch on press so opponent pieces are annotatable
            // without blocking the subsequent click-to-move on own pieces.
            if (e.pointerType === "mouse" && noteTarget) {
              onNoteTarget?.(noteTarget.id);
              return;
            }
            if (e.pointerType === "mouse") return;
            clearLongTimer();
            suppressClickKey.current = null;
            longTimer.current = window.setTimeout(() => {
              suppressClickKey.current = key;
              if (historyTarget) setFocusId(historyTarget.id);
              if (noteTarget) onNoteTarget?.(noteTarget.id);
              longTimer.current = null;
            }, LONG_PRESS_MS);
          }}
          onPointerUp={() => {
            clearLongTimer();
            if (suppressClickKey.current !== null) clearSuppressSoon();
          }}
          onPointerCancel={() => {
            clearLongTimer();
            suppressClickKey.current = null;
          }}
        >
          {piece ? (
            <PieceToken
              key={isMoving && moveStamp ? `${key}-${moveStamp}` : key}
              rank={piece.rank}
              owner={piece.owner}
              scheme={scheme}
              revealed={revealed}
              moving={isMoving}
              hit={isHit}
              hasMoved={showMoved}
              hasNote={showNote}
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
        {toggles.movementHistory ? <MovementTrail path={trailPath} /> : null}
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
  historyEligible: boolean,
  hasMoved: boolean,
  hasNote: boolean,
): string {
  const base = `Row ${coord.row + 1}, column ${coord.col + 1}`;
  if (cell.kind === "lake") return `${base}, lake`;
  if (cell.kind === "empty") return `${base}, empty`;
  const side = cell.piece.owner === human ? "your" : "opponent";
  const hist = historyEligible ? ", movement history available" : "";
  const moved = hasMoved ? ", has moved" : "";
  const note = hasNote ? ", has note" : "";
  if (!revealed) return `${base}, ${side} piece, hidden${moved}${note}${hist}`;
  return `${base}, ${side} ${rankName(cell.piece.rank)}${moved}${note}${hist}`;
}
